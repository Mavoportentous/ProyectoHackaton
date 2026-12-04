"use client";

import { formatMXN } from "@/lib/money";

export function PaidOverlay({
  amountCents,
  trackingKey,
  onClose,
}: {
  amountCents: number;
  trackingKey?: string | null;
  onClose: () => void;
}) {
  return (
    <div
      role="alert"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-green-600 p-8 text-center text-white"
    >
      <div className="text-8xl" aria-hidden>
        ✓
      </div>
      <p className="text-3xl font-semibold">Recibiste</p>
      <p className="text-6xl font-bold tabular-nums">{formatMXN(amountCents)}</p>
      {trackingKey && (
        <p className="text-base opacity-90">
          Clave de rastreo: <span className="font-mono">{trackingKey}</span>
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-6 rounded-2xl bg-white px-10 py-4 text-2xl font-semibold text-green-700"
      >
        Nuevo cobro
      </button>
    </div>
  );
}
