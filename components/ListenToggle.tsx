"use client";

import { SpeakerIcon, SpeakerOffIcon } from "@/components/icons";
import { useListen } from "@/components/ListenProvider";

/**
 * Barra de "Escuchar pagos" que va en el encabezado de todas las pantallas:
 * dice si el teléfono está escuchando y permite pausar o reanudar con un toque.
 */
export function ListenToggle() {
  const { enabled, voiceReady, setEnabled, activate } = useListen();

  if (!enabled) {
    return (
      <div className="flex items-center justify-between gap-3 border-b border-line py-2">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
          <SpeakerOffIcon size={15} />
          Escucha en pausa
        </p>
        <button
          type="button"
          onClick={activate}
          className="border border-ink px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-wider"
        >
          Reanudar
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2">
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
        <span className="relative flex h-2.5 w-2.5" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-live" />
        </span>
        <SpeakerIcon size={15} className="text-live" />
        {voiceReady ? "Escuchando pagos" : "Toca la pantalla para oír los pagos"}
      </p>
      <button
        type="button"
        onClick={() => setEnabled(false)}
        className="border border-ink px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-wider"
      >
        Pausar
      </button>
    </div>
  );
}
