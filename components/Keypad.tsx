"use client";

import { BackspaceIcon } from "@/components/icons";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"] as const;

/** Teclado en retícula con líneas finas, como en la propuesta editorial. */
export function Keypad({ onKey, disabled }: { onKey: (key: string) => void; disabled?: boolean }) {
  return (
    <div className="grid w-full grid-cols-3 border-l border-t border-line">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          onClick={() => onKey(k)}
          aria-label={k === "back" ? "Borrar" : k}
          className="flex h-16 items-center justify-center border-b border-r border-line text-3xl font-medium tabular-nums active:bg-ink active:text-paper disabled:opacity-40"
        >
          {k === "back" ? <BackspaceIcon size={26} /> : k}
        </button>
      ))}
    </div>
  );
}
