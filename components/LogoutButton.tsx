"use client";

import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/StatusIcon";
import { LogoutIcon } from "@/components/icons";

/**
 * "Salir": cierra la sesión del comercio (borra la cookie con DELETE /api/login) y vuelve al PIN.
 * Una PWA no puede cerrarse sola; salir = cerrar sesión. Pide confirmación con un aviso propio
 * (no con confirm() del navegador) para no cerrar la caja por un toque accidental.
 */
export function LogoutButton() {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Escape cierra el aviso.
  useEffect(() => {
    if (!asking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setAsking(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking, busy]);

  async function logout() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", { method: "DELETE" });
      if (!res.ok) throw new Error();
      // Recarga completa: limpia la escucha de pagos y las pantallas que Next guarda en memoria.
      window.location.replace("/login");
    } catch {
      setBusy(false);
      setError("No se pudo cerrar la sesión. Revisa tu conexión e inténtalo otra vez.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setAsking(true);
        }}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="flex h-[34px] items-center gap-1.5 border border-ink px-2.5 font-mono text-xs font-medium uppercase tracking-wider"
      >
        <LogoutIcon size={15} />
        Salir
      </button>

      {asking && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => !busy && setAsking(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-desc"
            className="w-full max-w-md border border-ink bg-paper p-5 text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <p id="logout-title" className="amount text-3xl">
              ¿Cerrar sesión?
            </p>
            <p id="logout-desc" className="mt-3 text-lg">
              Este celular dejará de escuchar pagos. Para volver a cobrar o ver el corte necesitarás el PIN.
            </p>
            {error && (
              <div className="mt-3">
                <ErrorNote>{error}</ErrorNote>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              disabled={busy}
              autoFocus
              className="mt-5 flex w-full items-center justify-center gap-3 bg-ink py-4 text-lg font-bold uppercase tracking-wide text-paper disabled:opacity-60"
            >
              <LogoutIcon size={20} /> {busy ? "Cerrando…" : "Cerrar sesión"}
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={busy}
              className="mt-3 w-full border border-ink py-3 font-mono text-sm font-medium uppercase tracking-wider"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
