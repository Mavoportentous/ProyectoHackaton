"use client";

import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon } from "@/components/icons";
import { NavBar } from "@/components/NavBar";
import { QrDisplay } from "@/components/QrDisplay";
import { ErrorNote } from "@/components/StatusIcon";

/** QR fijo de monto libre para pegar en el mostrador. Cada pago se anuncia en el modo bocina. */
export default function CartelPage() {
  const [qr, setQr] = useState<{ id: string; qrString: string | null } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/fixed-qr", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setQr(d.qr))
      .catch(() => setError("No se pudo cargar el QR del cartel."));
  }, []);

  async function crear() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/fixed-qr", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { qr?: { id: string; qrString: string | null }; error?: string };
      if (!res.ok || !data.qr) throw new Error(data.error ?? `No se pudo crear el QR (error ${res.status}).`);
      setQr(data.qr);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el QR.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <div className="print:hidden">
        <AppHeader subtitle="Cartel de mostrador · QR fijo" />
      </div>

      {qr === undefined && !error && <p className="label mt-6 text-center">Cargando…</p>}

      {qr === null && (
        <section className="flex flex-col items-center gap-5 py-10 text-center print:hidden">
          <p className="max-w-xs text-xl">
            Crea un QR fijo para pegar en tu mostrador. El cliente escribe el monto y la bocina anuncia cada pago.
          </p>
          <button
            onClick={crear}
            disabled={busy}
            className="flex w-full items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper disabled:opacity-30"
          >
            {busy ? (
              "Creando…"
            ) : (
              <>
                Crear QR de mostrador <ArrowRightIcon size={22} />
              </>
            )}
          </button>
        </section>
      )}

      {qr?.qrString && (
        <>
          {/* El cartel siempre es negro sobre blanco: se imprime igual en cualquier tema. */}
          <section className="mt-5 flex flex-col items-center gap-4 border-4 border-black bg-white px-6 py-8 text-center text-black">
            <p className="font-mono text-xs uppercase tracking-[0.2em]">Pagos con CoDi®</p>
            <p className="amount text-5xl">AQUÍ ACEPTAMOS CoDi</p>
            <div className="flex w-full justify-center border-y border-black/30 py-4">
              <QrDisplay value={qr.qrString} size={300} />
            </div>
            <p className="max-w-xs text-lg">Escanea con la app de tu banco y escribe el monto de tu compra.</p>
          </section>
          <button
            onClick={() => window.print()}
            className="mt-3 border border-ink py-3 font-mono text-sm font-medium uppercase tracking-wider print:hidden"
          >
            Imprimir cartel
          </button>
        </>
      )}

      {error && (
        <div className="mt-4 flex justify-center print:hidden">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-auto pt-6">
        <NavBar />
      </div>
    </main>
  );
}
