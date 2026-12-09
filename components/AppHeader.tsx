import { ThemeToggle } from "@/components/ThemeToggle";

/** Encabezado de todas las pantallas: "PAGADO", interruptor de tema y subtítulo entre líneas finas. */
export function AppHeader({ subtitle, showToggle = true }: { subtitle: string; showToggle?: boolean }) {
  return (
    <header className="w-full">
      <div className="flex items-center justify-between pb-3">
        <p className="text-2xl font-bold tracking-tight">PAGADO</p>
        {showToggle && <ThemeToggle />}
      </div>
      <p className="label border-y border-line py-2 text-ink/80">{subtitle}</p>
    </header>
  );
}
