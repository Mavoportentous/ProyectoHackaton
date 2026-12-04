"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
    setError("PIN incorrecto");
    setBusy(false);
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-4xl font-bold">Pagado</h1>
      <p className="text-lg text-neutral-500">Escribe el PIN del negocio</p>
      <form onSubmit={entrar} className="flex w-full max-w-xs flex-col gap-4">
        <input
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="rounded-xl border border-neutral-300 px-4 py-4 text-center text-3xl tracking-widest dark:border-neutral-700 dark:bg-neutral-900"
          aria-label="PIN"
          autoFocus
        />
        <button disabled={busy || !pin} className="rounded-2xl bg-green-600 py-4 text-2xl font-bold text-white disabled:opacity-50">
          {busy ? "Entrando…" : "Entrar"}
        </button>
        {error && <p className="text-center text-red-600">{error}</p>}
      </form>
    </main>
  );
}
