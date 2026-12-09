import { CheckIcon, XIcon } from "@/components/icons";

/**
 * Círculo de estado. Verde con palomita = pagado. Rojo con X = vencido o error.
 * Es la única parte de la interfaz (junto con el indicador de bocina) que lleva color.
 */
export function StatusIcon({ kind, size = 88 }: { kind: "ok" | "bad"; size?: number }) {
  const Icon = kind === "ok" ? CheckIcon : XIcon;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${kind === "ok" ? "bg-ok" : "bg-bad"}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2.5} />
    </span>
  );
}

/** Mensaje de error en línea con una X roja pequeña. */
export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex w-full max-w-sm items-start gap-3 border border-bad px-3 py-2 text-left text-bad">
      <StatusIcon kind="bad" size={22} />
      <span className="text-base leading-snug">{children}</span>
    </p>
  );
}
