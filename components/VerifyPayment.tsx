"use client";

import { useState } from "react";
import { ErrorNote, StatusIcon } from "@/components/StatusIcon";
import { formatMXN } from "@/lib/money";
import { findPaymentsByAmount, parseAmountToCents, type VerifiablePayment } from "@/lib/verify";

/**
 * "¿Te enseñaron una captura?": el encargado escribe el monto y ve si ese pago de verdad llegó hoy,
 * con su hora y su clave de rastreo de Banxico para compararlas con la captura.
 * Busca entre los pagos del corte, que ya se conciliaron con pey.
 */
export function VerifyPayment({ items, onRefresh, refreshing }: { items: VerifiablePayment[]; onRefresh: () => void; refreshing: boolean }) {
  const [input, setInput] = useState("");
  const cents = parseAmountToCents(input);
  const matches = cents === null ? [] : findPaymentsByAmount(items, cents);

  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  return (
    <section className="mt-5 border border-ink px-4 py-4" aria-label="Verificar un pago">
      <p className="amount text-2xl">¿Te enseñaron una captura?</p>
      <p className="mt-1 text-muted">Escribe el monto y revisa si ese pago de verdad llegó hoy.</p>

      <label className="label mt-3 block" htmlFor="verify-amount">
        Monto de la captura
      </label>
      <div className="mt-1 flex items-center border border-ink">
        <span className="amount pl-3 text-2xl text-muted">$</span>
        <input
          id="verify-amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="85.50"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="amount w-full bg-transparent px-2 py-3 text-2xl outline-none placeholder:text-line"
        />
      </div>

      {input.trim() !== "" && cents === null && <p className="mt-3 text-bad">Escribe un monto válido, por ejemplo 85.50.</p>}

      {cents !== null && matches.length > 0 && (
        <div className="mt-4" role="status">
          <p className="flex items-center gap-3 text-lg font-bold text-ok">
            <StatusIcon kind="ok" size={26} />
            Sí llegó: {matches.length === 1 ? "1 pago" : `${matches.length} pagos`} de {formatMXN(cents)} hoy
          </p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {matches.map((m) => (
              <li key={m.transactionId} className="grid grid-cols-[4.5rem_1fr] items-center gap-3 py-2">
                <span className="font-mono text-base tabular-nums">{hora(m.paidAt)}</span>
                <span className="flex min-w-0 flex-col">
                  <span className="label">Clave de rastreo</span>
                  <span className="break-all font-mono text-sm">{m.trackingKey ?? "—"}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">Compara la hora y la clave de rastreo con las de la captura.</p>
        </div>
      )}

      {cents !== null && matches.length === 0 && (
        <div className="mt-4 flex flex-col items-start gap-3">
          <ErrorNote>
            No hay ningún pago de {formatMXN(cents)} hoy. No entregues la mercancía: pide que pague con tu QR o espera a que suene.
          </ErrorNote>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="border border-ink px-3 py-2 font-mono text-xs font-medium uppercase tracking-wider disabled:opacity-60"
          >
            {refreshing ? "Revisando con pey…" : "Volver a revisar"}
          </button>
        </div>
      )}
    </section>
  );
}
