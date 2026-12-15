"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { NavBar } from "@/components/NavBar";
import { ErrorNote } from "@/components/StatusIcon";
import { VerifyPayment } from "@/components/VerifyPayment";
import { formatMXN } from "@/lib/money";

type Corte = {
  date: string;
  count: number;
  totalCents: number;
  items: { transactionId: string; amountCents: number; trackingKey: string | null; paidAt: string }[];
};

export default function CortePage() {
  const [corte, setCorte] = useState<Corte | null>(null);
  const [syncing, setSyncing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Primero concilia con pey (por si se perdió algún webhook) y luego carga el corte.
  const load = useCallback(() => {
    fetch("/api/reconcile", { method: "POST" })
      .catch(() => null)
      .finally(async () => {
        try {
          const res = await fetch("/api/corte", { cache: "no-store" });
          if (!res.ok) throw new Error();
          setCorte(await res.json());
          setError(null);
        } catch {
          setError("No se pudo cargar el corte. Revisa tu conexión e inténtalo de nuevo.");
        } finally {
          setSyncing(false);
        }
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    setSyncing(true);
    load();
  };

  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <AppHeader subtitle={corte ? `Corte del día · ${corte.date}` : "Corte del día"} />

      {syncing && !corte && <p className="label mt-6 text-center">Revisando pagos con pey…</p>}

      {error && (
        <div className="mt-6 flex justify-center">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      {corte && (
        <>
          <section className="mt-5 border border-ink px-4 py-5 text-center">
            <p className="label">Total cobrado</p>
            <p className="amount mt-2 text-6xl">{formatMXN(corte.totalCents)}</p>
            <p className="label mt-2">
              {corte.count} {corte.count === 1 ? "cobro" : "cobros"}
            </p>
          </section>

          <a
            href={`/api/corte?date=${corte.date}&format=csv`}
            className="mt-3 border border-ink py-3 text-center font-mono text-sm font-medium uppercase tracking-wider"
          >
            Descargar CSV
          </a>

          <VerifyPayment items={corte.items} onRefresh={refresh} refreshing={syncing} />

          {corte.items.length === 0 ? (
            <p className="mt-8 text-center text-lg text-muted">Todavía no hay cobros hoy.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {corte.items.map((it) => (
                <li key={it.transactionId} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-3">
                  <span className="font-mono text-base tabular-nums text-muted">{hora(it.paidAt)}</span>
                  <span className="truncate font-mono text-xs text-muted">{it.trackingKey ?? "—"}</span>
                  <span className="amount text-2xl">{formatMXN(it.amountCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <div className="mt-auto pt-6">
        <NavBar />
      </div>
    </main>
  );
}
