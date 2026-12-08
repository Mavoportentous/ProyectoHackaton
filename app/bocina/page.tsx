"use client";

import { useEffect, useRef, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { formatMXN, spokenAmount } from "@/lib/money";
import { announce, unlockSpeech } from "@/lib/speech";

type Row = { key: string; amountCents: number; paidAt: string };
type NewPayment = { id: number; transactionId: string; amountCents: number; trackingKey: string | null; paidAt: string };
type Corte = { count: number; totalCents: number; items: { transactionId: string; amountCents: number; paidAt: string }[] };

const POLL_MS = 3000;
const MAX_ROWS = 30;

/** Modo bocina: pantalla despierta que anuncia cada pago que entra (incluido el QR fijo). */
export default function BocinaPage() {
  const [active, setActive] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [totalCents, setTotalCents] = useState(0);
  const [count, setCount] = useState(0);
  const [summaryReady, setSummaryReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastId = useRef<number | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);

  async function activar() {
    unlockSpeech();
    try {
      wakeLock.current = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      /* Wake Lock no disponible: la pantalla podría apagarse */
    }
    setActive(true);
  }

  // Al volver a la pestaña, el Wake Lock se libera: se vuelve a pedir.
  useEffect(() => {
    if (!active) return;
    const onVis = async () => {
      if (document.visibilityState === "visible") {
        try {
          wakeLock.current = (await navigator.wakeLock?.request("screen")) ?? null;
        } catch {}
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void wakeLock.current?.release();
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const seen = new Set<string>(); // transactionId ya contados en el total

    async function poll(): Promise<{ lastId: number; items: NewPayment[] }> {
      const q = lastId.current === null ? "" : `?after=${lastId.current}`;
      const res = await fetch(`/api/payments${q}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Sin conexión");
      return res.json();
    }

    async function loadSummary() {
      // Total y pagos de hoy, para que la pantalla no arranque vacía.
      try {
        const res = await fetch("/api/corte", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Corte;
        if (stop) return;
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
      } catch {
        /* sin resumen: se sigue escuchando */
      }
    }

    async function tick() {
      try {
        const data = await poll();
        if (stop) return;
        lastId.current = data.lastId;
        if (data.items.length) {
          // Todo pago posterior a la activación se anuncia, en fila.
          for (const it of data.items) announce(`Recibiste ${spokenAmount(it.amountCents)}`);
          // Al total solo entra lo que el resumen de hoy no traía ya (evita contar doble).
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
        setError(null);
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Error");
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    }

    // Orden de arranque: 1) fijar el punto de partida (último pago), 2) cargar el resumen de hoy,
    // 3) empezar a escuchar. Un pago que entre entre 1 y 2 se anuncia, pero no se suma dos veces.
    (async () => {
      try {
        const start = await poll();
        if (stop) return;
        lastId.current = start.lastId;
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Error");
      }
      await loadSummary();
      if (stop) return;
      setSummaryReady(true);
      void tick();
    })();

    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [active]);

  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit" });

  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 pt-8">
      <h1 className="text-3xl font-bold">Modo bocina</h1>

      {!active ? (
        <>
          <p className="max-w-sm text-center text-lg opacity-80">
            Deja este teléfono en el mostrador: cada pago que entre se anuncia en voz alta.
          </p>
          <button onClick={activar} className="rounded-2xl bg-green-600 px-10 py-6 text-2xl font-bold text-white">
            Activar bocina 🔊
          </button>
        </>
      ) : (
        <>
          <p className="flex items-center gap-3 text-xl text-green-700 dark:text-green-400">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500" />
            </span>
            Escuchando pagos…
          </p>

          <section className="w-full max-w-sm rounded-2xl bg-neutral-100 p-5 text-center dark:bg-neutral-900">
            <p className="text-sm uppercase tracking-wide opacity-70">Vendido hoy</p>
            <p className="text-5xl font-bold tabular-nums">{formatMXN(totalCents)}</p>
            <p className="mt-1 text-lg opacity-80">
              {count === 1 ? "1 pago" : `${count} pagos`}
            </p>
          </section>
        </>
      )}

      {error && <p className="text-red-600">{error}</p>}

      {active && summaryReady && rows.length === 0 && (
        <p className="max-w-sm text-center text-lg opacity-70">
          Aún no hay pagos hoy. Deja esta pantalla abierta: el siguiente pago se anunciará en voz alta.
        </p>
      )}

      <ul className="w-full max-w-sm divide-y divide-neutral-200 dark:divide-neutral-800">
        {rows.map((r) => (
          <li key={r.key} className="flex justify-between py-3 text-2xl">
            <span className="tabular-nums">{hora(r.paidAt)}</span>
            <span className="font-bold tabular-nums">{formatMXN(r.amountCents)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto w-full">
        <NavBar />
      </div>
    </main>
  );
}
