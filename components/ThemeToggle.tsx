"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

// El tema vive en <html data-theme>. Este hook lo lee y se entera de cualquier cambio.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // Si el usuario nunca eligió, seguir al sistema cuando cambie.
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {}
    if (saved !== "light" && saved !== "dark") {
      document.documentElement.dataset.theme = mq.matches ? "dark" : "light";
    }
  };
  mq.addEventListener("change", onSystem);
  return () => {
    observer.disconnect();
    mq.removeEventListener("change", onSystem);
  };
}

const getTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const getServerTheme = (): Theme | null => null;

/** Aplica el tema y lo recuerda en este dispositivo. */
function applyTheme(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    /* modo privado: el tema dura solo esta visita */
  }
}

export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, getServerTheme);

  const btn = (value: Theme, label: string, Icon: typeof SunIcon) => {
    const active = theme === value;
    return (
      <button
        type="button"
        onClick={() => applyTheme(value)}
        aria-pressed={active}
        aria-label={label}
        title={label}
        className={`flex h-8 w-8 items-center justify-center ${active ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
      >
        <Icon size={16} />
      </button>
    );
  };

  return (
    <div className="flex border border-ink print:hidden" role="group" aria-label="Tema">
      {btn("light", "Modo claro", SunIcon)}
      {btn("dark", "Modo oscuro", MoonIcon)}
    </div>
  );
}
