import { ListenToggle } from "@/components/ListenToggle";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Encabezado de todas las pantallas: "PAGADO", interruptor de tema, subtítulo entre líneas finas
 * y la barra de "Escuchar pagos" (estado + Pausar / Reanudar).
 */
export function AppHeader({
  subtitle,
  showToggle = true,
  showListen = true,
}: {
  subtitle: string;
  showToggle?: boolean;
  showListen?: boolean;
}) {
  return (
    <header className="w-full print:hidden">
      <div className="flex items-center justify-between pb-3">
        <p className="text-2xl font-bold tracking-tight">PAGADO</p>
        {showToggle && <ThemeToggle />}
      </div>
      <p className="label border-y border-line py-2 text-ink/80">{subtitle}</p>
      {showListen && <ListenToggle />}
    </header>
  );
}
