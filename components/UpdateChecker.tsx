"use client";

import { useEffect, useState } from "react";

/**
 * Mantiene al día la PWA instalada.
 * Sin service worker, la app ya carga la última versión cada vez que se abre; el problema es cuando
 * se queda abierta horas (p. ej. en el mostrador con Escuchar pagos): seguiría con el código viejo.
 * Revisa /api/version al volver a la app y cada 5 minutos:
 *  - al volver a la app (estaba en segundo plano) y fuera de un cobro → recarga sola;
 *  - si está a la vista o en medio de un cobro → muestra "Actualizar" para no interrumpir.
 */
const MY_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";
const CHECK_EVERY_MS = 5 * 60_000;
const RELOADED_KEY = "pagado-recargada-para";

async function serverVersion(): Promise<string | null> {
  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: string };
    return data.version ?? null;
  } catch {
    return null; // sin red: se reintenta después
  }
}

function inCharge(): boolean {
  return window.location.pathname.startsWith("/cobro/");
}

function reload(version: string) {
  try {
    // Evita un ciclo de recargas si el servidor y el navegador no se ponen de acuerdo (caché intermedia).
    if (sessionStorage.getItem(RELOADED_KEY) === version) return false;
    sessionStorage.setItem(RELOADED_KEY, version);
  } catch {}
  window.location.reload();
  return true;
}

export function UpdateChecker() {
  const [newVersion, setNewVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!MY_VERSION) return;
    let stop = false;

    async function check(resumed: boolean) {
      const v = await serverVersion();
      if (stop || !v || v === MY_VERSION || v === "desconocida") return;
      if (resumed && !inCharge() && reload(v)) return;
      setNewVersion(v);
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void check(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(() => void check(false), CHECK_EVERY_MS);
    void check(false);
    return () => {
      stop = true;
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, []);

  if (!newVersion) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4 print:hidden"
      style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <div className="flex w-full max-w-md items-center justify-between gap-3 border border-ink bg-ink px-4 py-3 text-paper">
        <p className="text-sm">Hay una versión nueva de Pagado.</p>
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.setItem(RELOADED_KEY, newVersion);
            } catch {}
            window.location.reload();
          }}
          className="shrink-0 border border-paper px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-wider"
        >
          Actualizar
        </button>
      </div>
    </div>
  );
}
