"use client";

import { useState } from "react";
import { ArrowRightIcon, PhoneIcon, PrinterIcon, SpeakerIcon } from "@/components/icons";
import { useListen } from "@/components/ListenProvider";

export const ONBOARDED_STORAGE_KEY = "pagado-bienvenida";

const CARDS = [
  {
    icon: <PhoneIcon size={56} />,
    title: "Pagado es para ti, el que cobra",
    body: "Úsalo en tu celular. Tu cliente no instala nada: paga con la app de su banco usando CoDi.",
  },
  {
    icon: <SpeakerIcon size={56} />,
    title: "Tu celular te avisa en voz alta",
    body: "Cuando el dinero llega de verdad, escuchas “Recibiste 85 pesos”. Si no suena, no está pagado: adiós a las capturas falsas.",
  },
  {
    icon: <PrinterIcon size={56} />,
    title: "Tres formas de cobrar",
    body: "Con QR: tecleas el monto y volteas el celular hacia el cliente. Al celular: escribes su número y él aprueba en su banco. Cartel: imprimes un QR fijo para tu mostrador.",
  },
];

/**
 * Bienvenida de primer uso (tres tarjetas). La última activa la voz: en iPhone el teléfono
 * no puede hablar hasta que la persona toca un botón.
 */
export function Onboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activate } = useListen();
  const [step, setStep] = useState(0);

  if (!open) return null;
  const card = CARDS[step];
  const last = step === CARDS.length - 1;

  function finish() {
    activate();
    try {
      localStorage.setItem(ONBOARDED_STORAGE_KEY, "1");
    } catch {}
    setStep(0);
    onClose();
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Cómo funciona Pagado" className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-6 pt-5">
        <div className="flex items-center justify-between pb-3">
          <p className="text-2xl font-bold tracking-tight">PAGADO</p>
          <p className="label">
            {step + 1} / {CARDS.length}
          </p>
        </div>
        <p className="label border-y border-line py-2 text-ink/80">Cómo funciona</p>

        <section className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
          {card.icon}
          <p className="amount text-4xl">{card.title}</p>
          <p className="max-w-xs text-xl">{card.body}</p>
        </section>

        <div className="mb-4 flex justify-center gap-2" aria-hidden>
          {CARDS.map((_, i) => (
            <span key={i} className={`h-2 w-8 ${i === step ? "bg-ink" : "bg-line"}`} />
          ))}
        </div>

        {last ? (
          <button
            type="button"
            onClick={finish}
            className="flex items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
          >
            Activar voz y empezar <ArrowRightIcon size={22} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="flex items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper"
          >
            Siguiente <ArrowRightIcon size={22} />
          </button>
        )}
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="mt-3 border border-ink py-3 font-mono text-sm font-medium uppercase tracking-wider"
          >
            Atrás
          </button>
        )}
      </div>
    </div>
  );
}
