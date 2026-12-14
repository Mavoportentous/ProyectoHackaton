"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon } from "@/components/icons";
import { ErrorNote } from "@/components/StatusIcon";

export default function LoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; attemptsLeft?: number };
      if (res.status === 429) {
        setError(data.error ?? "Demasiados intentos. Espera unos minutos.");
      } else if (typeof data.attemptsLeft === "number" && data.attemptsLeft <= 2) {
        setError(
          `PIN incorrecto. ${data.attemptsLeft === 1 ? "Te queda 1 intento" : `Te quedan ${data.attemptsLeft} intentos`} antes de esperar 15 min.`,
        );
      } else {
        setError("PIN incorrecto. Inténtalo de nuevo.");
      }
    } catch {
      setError("Sin conexión con el servidor.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <AppHeader subtitle="Acceso al negocio" showListen={false} />
      <section className="flex flex-1 flex-col justify-center gap-6 py-10">
        <div className="text-center">
          <p className="amount text-5xl">HOLA</p>
          <p className="mt-2 text-lg text-muted">Escribe el PIN del negocio para cobrar.</p>
        </div>
        <form onSubmit={entrar} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="label">PIN</span>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="border border-ink bg-paper px-4 py-4 text-center font-mono text-3xl tracking-[0.5em] outline-none focus:border-2"
              autoFocus
            />
          </label>
          <button
            disabled={busy || !pin}
            className="flex items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper disabled:opacity-30"
          >
            {busy ? (
              "Entrando…"
            ) : (
              <>
                Entrar <ArrowRightIcon size={22} />
              </>
            )}
          </button>
          {error && (
            <div className="flex justify-center">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
