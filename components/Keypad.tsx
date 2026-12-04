"use client";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"] as const;

export function Keypad({ onKey, disabled }: { onKey: (key: string) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          onClick={() => onKey(k)}
          aria-label={k === "back" ? "Borrar" : k}
          className="h-16 rounded-2xl bg-neutral-100 text-3xl font-semibold text-neutral-900 active:bg-neutral-300 disabled:opacity-40 dark:bg-neutral-800 dark:text-neutral-50 dark:active:bg-neutral-700"
        >
          {k === "back" ? "⌫" : k}
        </button>
      ))}
    </div>
  );
}
