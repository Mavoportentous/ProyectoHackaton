"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Countdown } from "@/components/Countdown";
import { ArrowRightIcon, HourglassIcon, PhoneIcon } from "@/components/icons";
import { PaidOverlay } from "@/components/PaidOverlay";
import { QrDisplay } from "@/components/QrDisplay";
import { ErrorNote, StatusIcon } from "@/components/StatusIcon";
import { formatMXN, spokenAmount } from "@/lib/money";
import { markAnnounced } from "@/lib/announced";
import { announce } from "@/lib/speech";

type ChargeState = {
  id: string;
  kind: "qr" | "pn" | "fixed";
  status: "pending" | "paid" | "expired";
  amountCents: number;
  qrString: string | null;
  phoneLast4: string | null;
  expiresAt: string | null;
  payment: { transactionId: string; amountCents: number; trackingKey: string | null; paidAt: string } | null;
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
        if (!res.ok) throw new Error(res.status === 404 ? "Ese cobro no existe." : "Sin conexión con el servidor.");
        const data = (await res.json()) as ChargeState;
        if (stop) return;
        setCharge(data);
        setError(null);
        if (data.status === "paid" && !announced.current) {
          announced.current = true;
          // Solo se anuncia lo que pey confirmó, y una sola vez: si la escucha global ya lo dijo, aquí no se repite.
          const tx = data.payment?.transactionId ?? `charge:${data.id}`;
          if (markAnnounced(tx)) announce(`Recibiste ${spokenAmount(data.payment?.amountCents ?? data.amountCents)}`);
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

  const subtitle = charge?.kind === "pn" ? "Cobro al celular" : "Cobro con código QR";
  // replace (no push): así "atrás" no regresa a este QR después de cobrar o cancelar.
  const goHome = () => router.replace("/");

  // Cargando, o el cobro no se pudo leer.
  if (!charge) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
        <AppHeader subtitle="Cobro" />
        <section className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          {error ? (
            <>
              <StatusIcon kind="bad" size={72} />
              <p className="text-xl font-bold">{error}</p>
              <button onClick={goHome} className="border border-ink px-6 py-3 font-mono text-sm uppercase tracking-wider">
                Volver a cobrar
              </button>
            </>
          ) : (
            <p className="label">Cargando cobro…</p>
          )}
        </section>
      </main>
    );
  }

  if (charge.status === "paid") {
    return (
      <PaidOverlay
        amountCents={charge.payment?.amountCents ?? charge.amountCents}
        trackingKey={charge.payment?.trackingKey}
        paidAt={charge.payment?.paidAt}
        onClose={goHome}
      />
    );
  }

  // Venció sin pago: mismo lenguaje que "pagado", pero con X roja.
  if (charge.status === "expired") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-6 pt-5">
        <AppHeader subtitle={subtitle} />
        <section className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <StatusIcon kind="bad" size={96} />
          <p className="text-lg font-bold text-bad">SIN PAGO</p>
          <p className="amount mt-2 text-5xl">COBRO VENCIDO</p>
          <p className="amount text-5xl text-muted line-through decoration-2">{formatMXN(charge.amountCents)}</p>
          <p className="mt-2 max-w-xs text-lg text-muted">El cliente no pagó a tiempo. Genera un cobro nuevo.</p>
        </section>
        <button
          onClick={goHome}
          className="flex items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
        >
          Nuevo cobro <ArrowRightIcon size={22} />
        </button>
      </main>
    );
  }

  // Pendiente: QR o push esperando el pago.
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-6 pt-5">
      <AppHeader subtitle={subtitle} />

      <section className="flex flex-col items-center gap-2 py-6">
        <p className="label">Monto a cobrar</p>
        <p className="amount text-7xl">{formatMXN(charge.amountCents)}</p>
        <p className="label mt-1">
          {charge.kind === "qr" ? "Voltea el celular hacia el cliente" : "Solicitud enviada al celular"}
        </p>
      </section>

      {charge.kind === "qr" && charge.qrString ? (
        <div className="flex justify-center">
          <div className="qr-frame w-full" style={{ maxWidth: 288 }}>
            <span className="qr-corners" aria-hidden />
            {/* El QR siempre va negro sobre blanco (así lo leen los bancos), también en modo oscuro. */}
            <QrDisplay value={charge.qrString} size={260} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 border border-line px-5 py-8 text-center">
          <PhoneIcon size={44} />
          <p className="text-xl">
            Celular terminación <span className="font-mono font-bold">{charge.phoneLast4}</span>
          </p>
          <p className="text-muted">Pide al cliente que apruebe el cobro en su app bancaria.</p>
        </div>
      )}

      <div className="mt-5 border border-ink px-4 py-3 text-center">
        <p className="flex items-center justify-center gap-2 font-mono text-base font-medium uppercase tracking-wider">
          <HourglassIcon size={18} />
          {charge.expiresAt ? (
            <>
              Vence en <Countdown until={charge.expiresAt} /> min
            </>
          ) : (
            "Esperando el pago"
          )}
        </p>
        <p className="label mt-1">
          {charge.kind === "qr" ? "Escanea con CoDi o banca móvil" : "Se aprueba desde la app del banco"}
        </p>
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 font-mono text-sm uppercase tracking-wider text-muted">
        <span className="h-2 w-2 animate-pulse rounded-full bg-ink" aria-hidden />
        Esperando el pago…
      </p>

      {error && (
        <div className="mt-3 flex justify-center">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-auto pt-6">
        <button
          onClick={goHome}
          className="w-full border border-ink py-4 font-mono text-base font-medium uppercase tracking-wider"
        >
          Cancelar cobro
        </button>
      </div>
    </main>
  );
}
