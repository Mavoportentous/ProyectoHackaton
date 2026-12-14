"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Cobrar" },
  { href: "/bocina", label: "Escuchar pagos" },
  { href: "/corte", label: "Corte" },
  { href: "/cartel", label: "Cartel" },
];

export function NavBar() {
  const pathname = usePathname();
  return (
    <nav className="grid w-full grid-cols-4 border-t border-line print:hidden">
      {LINKS.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            // Las pestañas reemplazan el historial: "atrás" ya no regresa a un QR viejo.
            replace
            aria-current={active ? "page" : undefined}
            className={`-mt-px flex min-h-14 items-center justify-center border-t-2 px-1 py-2 text-center font-mono text-xs uppercase leading-tight tracking-wider ${
              active ? "border-ink font-medium text-ink" : "border-transparent text-muted"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
