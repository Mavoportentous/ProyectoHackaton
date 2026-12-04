import Link from "next/link";

const LINKS = [
  { href: "/", label: "Cobrar" },
  { href: "/bocina", label: "Bocina" },
  { href: "/corte", label: "Corte" },
  { href: "/cartel", label: "Cartel" },
];

export function NavBar() {
  return (
    <nav className="flex w-full justify-around border-t border-neutral-200 py-3 text-lg font-medium dark:border-neutral-800 print:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="px-3 py-1">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
