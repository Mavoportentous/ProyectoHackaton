"use client";

import { useEffect, useRef } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon, SpeakerIcon } from "@/components/icons";
import { useListen } from "@/components/ListenProvider";
import { NavBar } from "@/components/NavBar";
import { ErrorNote } from "@/components/StatusIcon";
import { formatMXN } from "@/lib/money";

/**
 * Escuchar pagos (modo mostrador). La escucha en sí vive en <ListenProvider> y sigue encendida
 * al salir de aquí; esta pantalla agrega la vista para dejar el teléfono en el mostrador:
 * total del día en grande, lista de pagos y pantalla siempre encendida (Wake Lock).
 */
export default function EscucharPagosPage() {
  const { enabled, setEnabled, activate, totalCents, count, rows, summaryReady, error } = useListen();
  const wakeLock = useRef<WakeLockSentinel | null>(null);

  // Pantalla despierta solo mientras esta vista esté abierta y la escucha encendida.
  useEffect(() => {
    if (!enabled) return;
    let released = false;
    const request = async () => {
      try {
        const lock = (await navigator.wakeLock?.request("screen")) ?? null;
        if (released) void lock?.release();
        else wakeLock.current = lock;
      } catch {
        /* Wake Lock no disponible: la pantalla podría apagarse */
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") void request();
    };
    void request();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVis);
      void wakeLock.current?.release();
      wakeLock.current = null;
    };
  }, [enabled]);

  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <AppHeader subtitle="Escuchar pagos · modo mostrador" />

      {!enabled ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
          <SpeakerIcon size={56} />
          <p className="max-w-xs text-xl">
            Tu celular dice en voz alta cada pago que de verdad llegó. Ya no tienes que confiar en capturas de pantalla.
          </p>
          <p className="max-w-xs text-muted">
            Déjalo en el mostrador, conectado al cargador. Sirve con el cartel de QR y con los cobros que generes.
          </p>
          <button
            onClick={activate}
            className="flex w-full items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
          >
            Escuchar pagos <ArrowRightIcon size={22} />
          </button>
        </section>
      ) : (
        <>
          <p className="mt-4 text-center text-muted">
            Cada pago confirmado se anuncia en voz alta, aunque cambies de pantalla. La pantalla no se apaga mientras estés aquí.
          </p>

          <section className="mt-4 border border-ink px-4 py-5 text-center">
            <p className="label">Vendido hoy</p>
            <p className="amount mt-2 text-6xl">{formatMXN(totalCents)}</p>
            <p className="label mt-2">{count === 1 ? "1 pago" : `${count} pagos`}</p>
          </section>

          {error && (
            <div className="mt-3 flex justify-center">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}

          {summaryReady && rows.length === 0 && (
            <p className="mt-8 text-center text-lg text-muted">
              Aún no hay pagos hoy. El siguiente pago se anunciará en voz alta.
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

          <button
            type="button"
            onClick={() => setEnabled(false)}
            className="mt-5 border border-ink py-4 font-mono text-base font-medium uppercase tracking-wider"
          >
            Pausar escucha
          </button>
        </>
      )}

      <div className="mt-auto pt-6">
        <NavBar />
      </div>
    </main>
  );
}
