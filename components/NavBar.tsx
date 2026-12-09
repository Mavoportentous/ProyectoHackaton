"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Cobrar" },
  { href: "/bocina", label: "Bocina" },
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
            aria-current={active ? "page" : undefined}
            className={`-mt-px border-t-2 py-4 text-center font-mono text-sm uppercase tracking-wider ${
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
