"use client";

import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon, SpeakerIcon } from "@/components/icons";
import { NavBar } from "@/components/NavBar";
import { ErrorNote } from "@/components/StatusIcon";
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
      if (!res.ok) throw new Error("Sin conexión con el servidor. Reintentando…");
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
      } catch {
        // Sin red o servidor caído: se avisa y se sigue intentando.
        if (!stop) setError("Sin conexión con el servidor. Reintentando…");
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
      } catch {
        if (!stop) setError("Sin conexión con el servidor. Reintentando…");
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
    new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <AppHeader subtitle="Modo bocina" />

      {!active ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
          <SpeakerIcon size={56} />
          <p className="max-w-xs text-xl">Deja este teléfono en el mostrador: cada pago que entre se anuncia en voz alta.</p>
          <button
            onClick={activar}
            className="flex w-full items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
          >
            Activar bocina <ArrowRightIcon size={22} />
          </button>
        </section>
      ) : (
        <>
          <section className="mt-5 border border-ink px-4 py-5 text-center">
            <p className="label">Vendido hoy</p>
            <p className="amount mt-2 text-6xl">{formatMXN(totalCents)}</p>
            <p className="label mt-2">{count === 1 ? "1 pago" : `${count} pagos`}</p>
          </section>

          <p className="mt-3 flex items-center justify-center gap-2 border border-line py-2 font-mono text-xs uppercase tracking-wider">
            <span className="relative flex h-2.5 w-2.5" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-live" />
            </span>
            <SpeakerIcon size={15} className="text-live" />
            Bocina activa · escuchando pagos
          </p>

          {error && (
            <div className="mt-3 flex justify-center">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}

          {summaryReady && rows.length === 0 && (
            <p className="mt-8 text-center text-lg text-muted">
              Aún no hay pagos hoy. Deja esta pantalla abierta: el siguiente pago se anunciará en voz alta.
            </p>
          )}

          <ul className="mt-3 divide-y divide-line border-b border-line">
            {rows.map((r, i) => (
              <li key={r.key} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-3">
                <span className="font-mono text-base tabular-nums text-muted">{hora(r.paidAt)}</span>
                <span className="amount text-2xl">{formatMXN(r.amountCents)}</span>
                <span className="flex items-center gap-2 font-mono text-sm text-muted">
                  CoDi
                  {i === 0 && <SpeakerIcon size={16} className="text-live" />}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-auto pt-6">
        <NavBar />
      </div>
    </main>
  );
}
