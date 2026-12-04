"use client";

import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { QrDisplay } from "@/components/QrDisplay";

/** QR fijo de monto libre para pegar en el mostrador. Cada pago se anuncia en el modo bocina. */
export default function CartelPage() {
  const [qr, setQr] = useState<{ id: string; qrString: string | null } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/fixed-qr", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setQr(d.qr))
      .catch(() => setError("No se pudo cargar el QR"));
  }, []);

  async function crear() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/fixed-qr", { method: "POST" });
    const data = await res.json();
    if (res.ok) setQr(data.qr);
    else setError(data.error ?? "Error");
    setBusy(false);
  }

  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 pt-8">
      {qr === undefined && <p>Cargando…</p>}
      {qr === null && (
        <button
          onClick={crear}
          disabled={busy}
          className="rounded-2xl bg-green-600 px-8 py-5 text-2xl font-bold text-white print:hidden"
        >
          {busy ? "Creando…" : "Crear QR de mostrador"}
        </button>
      )}
      {qr?.qrString && (
        <section className="flex flex-col items-center gap-4 rounded-3xl border-4 border-black bg-white p-8 text-black">
          <p className="text-4xl font-black">Aquí aceptamos CoDi®</p>
          <QrDisplay value={qr.qrString} size={360} />
          <p className="max-w-xs text-center text-xl">Escanea con la app de tu banco y escribe el monto de tu compra</p>
        </section>
      )}
      {qr?.qrString && (
        <button onClick={() => window.print()} className="text-xl underline print:hidden">
          Imprimir cartel
        </button>
      )}
      {error && <p className="text-red-600">{error}</p>}
      <div className="mt-auto w-full">
        <NavBar />
      </div>
    </main>
  );
}
