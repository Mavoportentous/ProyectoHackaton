import { ListenToggle } from "@/components/ListenToggle";
import { LogoutButton } from "@/components/LogoutButton";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Encabezado de todas las pantallas: "PAGADO", interruptor de tema, botón "Salir" (cerrar sesión),
 * subtítulo entre líneas finas y la barra de "Escuchar pagos" (estado + Pausar / Reanudar).
 */
export function AppHeader({
  subtitle,
  showToggle = true,
  showListen = true,
  showLogout = showListen,
}: {
  subtitle: string;
  showToggle?: boolean;
  showListen?: boolean;
  /** Por defecto igual que showListen: oculto en el login y en la pantalla de pagado. */
  showLogout?: boolean;
}) {
  return (
    <header className="w-full print:hidden">
      <div className="flex items-center justify-between gap-3 pb-3">
        <p className="text-2xl font-bold tracking-tight">PAGADO</p>
        <div className="flex items-center gap-2">
          {showToggle && <ThemeToggle />}
          {showLogout && <LogoutButton />}
        </div>
      </div>
      <p className="label border-y border-line py-2 text-ink/80">{subtitle}</p>
      {showListen && <ListenToggle />}
    </header>
  );
}
