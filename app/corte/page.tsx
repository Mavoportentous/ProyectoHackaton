"use client";

import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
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

  useEffect(() => {
    // Primero concilia con pey (por si se perdió algún webhook) y luego carga el corte.
    fetch("/api/reconcile", { method: "POST" })
      .catch(() => null)
      .finally(async () => {
        setSyncing(false);
        const res = await fetch("/api/corte", { cache: "no-store" });
        if (res.ok) setCorte(await res.json());
      });
  }, []);

  return (
    <main className="flex flex-1 flex-col items-center gap-5 px-4 pt-8">
      <h1 className="text-3xl font-bold">Corte del día</h1>
      {syncing && <p className="text-neutral-500">Revisando pagos con pey…</p>}
      {corte && (
        <>
          <p className="text-lg text-neutral-500">{corte.date}</p>
          <p className="text-5xl font-bold tabular-nums">{formatMXN(corte.totalCents)}</p>
          <p className="text-lg">
            {corte.count} {corte.count === 1 ? "cobro" : "cobros"}
          </p>
          <a href={`/api/corte?date=${corte.date}&format=csv`} className="rounded-xl border px-5 py-2 text-lg">
            Descargar CSV
          </a>
          <ul className="w-full max-w-md divide-y divide-neutral-200 dark:divide-neutral-800">
            {corte.items.map((it) => (
              <li key={it.transactionId} className="flex items-center justify-between gap-3 py-3">
                <span className="tabular-nums text-lg">
                  {new Date(it.paidAt).toLocaleTimeString("es-MX", {
                    timeZone: "America/Mexico_City",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="truncate font-mono text-xs text-neutral-500">{it.trackingKey ?? "—"}</span>
                <span className="text-xl font-bold tabular-nums">{formatMXN(it.amountCents)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-auto w-full">
        <NavBar />
      </div>
    </main>
  );
}
