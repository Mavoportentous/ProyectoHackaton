"use client";

import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon, SpeakerIcon } from "@/components/icons";
import { StatusIcon } from "@/components/StatusIcon";
import { formatMXN } from "@/lib/money";

/**
 * Pantalla "Recibiste". Va invertida (.inverse): negra en modo claro y blanca en modo oscuro,
 * para que el vendedor vea el pago desde lejos. La palomita es verde en los dos modos.
 */
export function PaidOverlay({
  amountCents,
  trackingKey,
  paidAt,
  onClose,
}: {
  amountCents: number;
  trackingKey?: string | null;
  paidAt?: string | null;
  onClose: () => void;
}) {
  const hora = paidAt
    ? new Date(paidAt).toLocaleString("es-MX", {
        timeZone: "America/Mexico_City",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
    : null;
  const amount = formatMXN(amountCents);

  return (
    <div role="alert" className="inverse fixed inset-0 z-50 overflow-y-auto bg-paper text-ink">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-6 pt-5">
        <AppHeader subtitle="Confirmación de pago" showToggle={false} showListen={false} />

        <section className="flex flex-col items-center gap-3 py-8 text-center">
          <StatusIcon kind="ok" size={96} />
          <p className="text-lg font-bold text-ok">¡PAGADO!</p>
          <p className="amount mt-2 text-5xl">RECIBISTE</p>
          <p className="amount text-7xl">{amount}</p>
        </section>

        <p className="flex items-center justify-center gap-2 border border-line px-3 py-2 font-mono text-xs uppercase tracking-wider">
          <SpeakerIcon size={16} className="text-live" />
          Voz: “Recibiste {amount}”
        </p>

        <dl className="mt-4 divide-y divide-line border-y border-line font-mono text-sm">
          <div className="flex justify-between py-3">
            <dt className="label">Método</dt>
            <dd className="font-medium">CoDi</dd>
          </div>
          {trackingKey && (
            <div className="flex justify-between gap-4 py-3">
              <dt className="label">Clave de rastreo</dt>
              <dd className="truncate font-medium">{trackingKey}</dd>
            </div>
          )}
          {hora && (
            <div className="flex justify-between py-3">
              <dt className="label">Fecha y hora</dt>
              <dd className="font-medium uppercase">{hora}</dd>
            </div>
          )}
        </dl>

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
          >
            Nuevo cobro <ArrowRightIcon size={22} />
          </button>
        </div>
      </div>
    </div>
  );
}
