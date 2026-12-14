"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { markAnnounced } from "@/lib/announced";
import { spokenAmount } from "@/lib/money";
import { announce, isSpeechUnlocked, unlockSpeech } from "@/lib/speech";

/**
 * "Escuchar pagos" vive aquí, en el layout, y no en una pantalla.
 * Así sigue encendido al cambiar de pestaña (antes se apagaba al salir de la Bocina)
 * y el estado (escuchando / en pausa) se ve y se cambia desde el encabezado de todas las pantallas.
 */

export type ListenRow = { key: string; amountCents: number; paidAt: string };
type NewPayment = { id: number; transactionId: string; amountCents: number; trackingKey: string | null; paidAt: string };
type Corte = { count: number; totalCents: number; items: { transactionId: string; amountCents: number; paidAt: string }[] };

type ListenState = {
  /** El encargado quiere escuchar pagos (se guarda en el teléfono). */
  enabled: boolean;
  /** El navegador ya permite hablar (en iPhone y Chrome hace falta un toque en esta carga de la página). */
  voiceReady: boolean;
  setEnabled: (on: boolean) => void;
  /** Llamar dentro de un clic: desbloquea la voz y enciende la escucha. */
  activate: () => void;
  totalCents: number;
  count: number;
  rows: ListenRow[];
  summaryReady: boolean;
  error: string | null;
};

const ListenContext = createContext<ListenState | null>(null);

export const LISTEN_STORAGE_KEY = "pagado-escuchar";
const POLL_MS = 3000;
const POLL_UNAUTH_MS = 10000;
const MAX_ROWS = 30;

// Preferencia "escuchar / pausa" guardada en el teléfono. Encendida salvo que el encargado la pause.
const listeners = new Set<() => void>();
let memoryValue: boolean | null = null; // respaldo si localStorage no está disponible (modo privado)

function subscribeEnabled(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LISTEN_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getEnabled(): boolean {
  try {
    const saved = localStorage.getItem(LISTEN_STORAGE_KEY);
    if (saved !== null) return saved !== "off";
  } catch {}
  return memoryValue ?? true;
}

const getServerEnabled = () => false;

function writeEnabled(on: boolean) {
  memoryValue = on;
  try {
    localStorage.setItem(LISTEN_STORAGE_KEY, on ? "on" : "off");
  } catch {}
  listeners.forEach((l) => l());
}

export function useListen(): ListenState {
  const ctx = useContext(ListenContext);
  if (!ctx) throw new Error("useListen va dentro de <ListenProvider>");
  return ctx;
}

export function ListenProvider({ children }: { children: React.ReactNode }) {
  const enabled = useSyncExternalStore(subscribeEnabled, getEnabled, getServerEnabled);
  const [voiceReady, setVoiceReady] = useState(false);
  const [totalCents, setTotalCents] = useState(0);
  const [count, setCount] = useState(0);
  const [rows, setRows] = useState<ListenRow[]>([]);
  const [summaryReady, setSummaryReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastId = useRef<number | null>(null);

  // Cualquier toque en la pantalla desbloquea la voz (requisito de iPhone y de Chrome).
  useEffect(() => {
    if (voiceReady || isSpeechUnlocked()) return;
    const onGesture = () => {
      unlockSpeech();
      setVoiceReady(true);
    };
    window.addEventListener("pointerdown", onGesture, { once: true });
    window.addEventListener("keydown", onGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, [voiceReady]);

  const setEnabled = useCallback((on: boolean) => {
    if (!on) {
      setSummaryReady(false);
      setError(null);
    }
    writeEnabled(on);
  }, []);

  const activate = useCallback(() => {
    unlockSpeech();
    setVoiceReady(true);
    setEnabled(true);
  }, [setEnabled]);

  // Escucha: una sola consulta para toda la app, mientras esté encendida.
  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const seen = new Set<string>(); // transactionId ya sumados al total de hoy

    async function poll(): Promise<{ lastId: number; items: NewPayment[] } | "unauth"> {
      const q = lastId.current === null ? "" : `?after=${lastId.current}`;
      const res = await fetch(`/api/payments${q}`, { cache: "no-store" });
      if (res.status === 401) return "unauth"; // pantalla de login: se espera sin avisar
      if (!res.ok) throw new Error();
      return res.json();
    }

    async function loadSummary() {
      try {
        const res = await fetch("/api/corte", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Corte;
        if (stop) return;
        seen.clear();
        for (const it of data.items) seen.add(it.transactionId);
        setTotalCents(data.totalCents);
        setCount(data.count);
        setRows(
          data.items
            .slice()
            .reverse()
            .slice(0, MAX_ROWS)
            .map((it) => ({ key: it.transactionId, amountCents: it.amountCents, paidAt: it.paidAt })),
        );
        setSummaryReady(true);
      } catch {
        /* sin resumen: se sigue escuchando */
      }
    }

    async function tick() {
      let wait = POLL_MS;
      try {
        // Primera vuelta (o después del login): fija el punto de partida "desde ahora" y carga el día.
        if (lastId.current === null) {
          const start = await poll();
          if (stop) return;
          if (start === "unauth") {
            wait = POLL_UNAUTH_MS;
          } else {
            lastId.current = start.lastId;
            await loadSummary();
          }
        } else {
          const data = await poll();
          if (stop) return;
          if (data === "unauth") {
            lastId.current = null;
            wait = POLL_UNAUTH_MS;
          } else {
            lastId.current = data.lastId;
            for (const it of data.items) {
              // Solo se anuncia lo que pey confirmó, y una sola vez aunque la pantalla de cobro también lo vea.
              if (markAnnounced(it.transactionId)) announce(`Recibiste ${spokenAmount(it.amountCents)}`);
            }
            const fresh = data.items.filter((it) => !seen.has(it.transactionId));
            fresh.forEach((it) => seen.add(it.transactionId));
            if (fresh.length) {
              const newRows = fresh
                .slice()
                .reverse()
                .map((it) => ({ key: it.transactionId, amountCents: it.amountCents, paidAt: it.paidAt }));
              setRows((prev) => [...newRows, ...prev].slice(0, MAX_ROWS));
              setTotalCents((t) => t + fresh.reduce((sum, it) => sum + it.amountCents, 0));
              setCount((c) => c + fresh.length);
            }
          }
        }
        if (!stop) setError(null);
      } catch {
        if (!stop) setError("Sin conexión con el servidor. Reintentando…");
      }
      if (!stop) timer = setTimeout(tick, wait);
    }

    lastId.current = null; // al reanudar se escucha "desde ahora"
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [enabled]);

  return (
    <ListenContext.Provider
      value={{ enabled, voiceReady: voiceReady || (typeof window !== "undefined" && enabled && isSpeechUnlocked()), setEnabled, activate, totalCents, count, rows, summaryReady, error }}
    >
      {children}
    </ListenContext.Provider>
  );
}
