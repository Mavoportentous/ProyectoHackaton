"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/Countdown";
import { PaidOverlay } from "@/components/PaidOverlay";
import { QrDisplay } from "@/components/QrDisplay";
import { formatMXN, spokenAmount } from "@/lib/money";
import { announce } from "@/lib/speech";

type ChargeState = {
  id: string;
  kind: "qr" | "pn" | "fixed";
  status: "pending" | "paid" | "expired";
  amountCents: number;
  qrString: string | null;
  phoneLast4: string | null;
  expiresAt: string | null;
  payment: { amountCents: number; trackingKey: string | null; paidAt: string } | null;
};

const POLL_MS = 2000;

export function CobroView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [charge, setCharge] = useState<ChargeState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const announced = useRef(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      try {
        const res = await fetch(`/api/charges/${id}`, { cache: "no-store" });
        if (!res.ok) throw new Error(res.status === 404 ? "Ese cobro no existe" : "Sin conexión con el servidor");
        const data = (await res.json()) as ChargeState;
        if (stop) return;
        setCharge(data);
        setError(null);
        if (data.status === "paid" && !announced.current) {
          announced.current = true;
          // Solo se anuncia lo que pey confirmó.
          announce(`Recibiste ${spokenAmount(data.payment?.amountCents ?? data.amountCents)}`);
        }
        if (data.status !== "pending") return; // deja de consultar
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Error");
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    }

    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id]);

  if (!charge) {
    return <p className="p-8 text-center text-xl">{error ?? "Cargando cobro…"}</p>;
  }

  if (charge.status === "paid") {
    return (
      <PaidOverlay
        amountCents={charge.payment?.amountCents ?? charge.amountCents}
        trackingKey={charge.payment?.trackingKey}
        onClose={() => router.push("/")}
      />
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-white px-4 py-8 text-black">
      <p className="text-5xl font-bold tabular-nums">{formatMXN(charge.amountCents)}</p>

      {charge.status === "expired" ? (
        <>
          <p className="text-2xl font-semibold text-red-600">El cobro venció sin pago</p>
          <button
            onClick={() => router.push("/")}
            className="rounded-2xl bg-green-600 px-10 py-4 text-2xl font-bold text-white"
          >
            Generar nuevo cobro
          </button>
        </>
      ) : (
        <>
          {charge.kind === "qr" && charge.qrString ? (
            <>
              <QrDisplay value={charge.qrString} size={320} />
              <p className="text-xl">Escanea con la app de tu banco (CoDi®)</p>
            </>
          ) : (
            <p className="max-w-xs text-center text-2xl">
              Enviamos la solicitud al celular terminación <b>{charge.phoneLast4}</b>. Pide al cliente que la apruebe en
              su app bancaria.
            </p>
          )}
          {charge.expiresAt && (
            <p className="text-lg text-neutral-600">
              Vence en <Countdown until={charge.expiresAt} />
            </p>
          )}
          <p className="animate-pulse text-lg text-neutral-500">Esperando el pago…</p>
          <button onClick={() => router.push("/")} className="text-lg underline">
            Cancelar
          </button>
        </>
      )}
      {error && <p className="text-red-600">{error}</p>}
    </main>
  );
}
