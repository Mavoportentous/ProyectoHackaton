"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Keypad } from "@/components/Keypad";
import { NavBar } from "@/components/NavBar";
import { formatMXN, keypadPress } from "@/lib/money";
import { unlockSpeech } from "@/lib/speech";

export default function CobrarPage() {
  const router = useRouter();
  const [cents, setCents] = useState(0);
  const [mode, setMode] = useState<"qr" | "pn">("qr");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cobrar() {
    if (busy || cents < 1) return;
    unlockSpeech(); // el clic cuenta como gesto: iOS permite hablar después
    setBusy(true); // bloquea el botón: nunca dos cobros por un doble toque
    setError(null);
    try {
      const res = await fetch("/api/charges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: mode, amountCents: cents, phone: mode === "pn" ? phone : undefined }),
      });
      // Un 500 del servidor puede venir sin cuerpo: no asumir que hay JSON.
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string; detail?: string };
      if (!res.ok) {
        const msg = data.error ?? `No se pudo crear el cobro (error ${res.status}).`;
        throw new Error(data.detail ? `${msg} [${data.detail}]` : msg);
      }
      router.push(`/cobro/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  }

  const phoneOk = /^[0-9]{10}$/.test(phone);
  const canCharge = cents > 0 && !busy && (mode === "qr" || phoneOk);

  return (
    <main className="flex flex-1 flex-col items-center gap-5 px-4 pt-6">
      <h1 className="text-xl font-semibold">Pagado</h1>

      <p className="text-6xl font-bold tabular-nums" aria-live="polite">
        {formatMXN(cents)}
      </p>

      <div className="flex rounded-xl bg-neutral-100 p-1 text-lg dark:bg-neutral-800" role="tablist">
        {(["qr", "pn"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-5 py-2 font-medium ${mode === m ? "bg-white shadow dark:bg-neutral-950" : "opacity-70"}`}
          >
            {m === "qr" ? "Con QR" : "Al celular"}
          </button>
        ))}
      </div>

      {mode === "pn" && (
        <input
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Celular del cliente (10 dígitos)"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
          className="w-full max-w-sm rounded-xl border border-neutral-300 px-4 py-3 text-xl tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
        />
      )}

      <Keypad onKey={(k) => setCents((c) => keypadPress(c, k))} disabled={busy} />

      {error && <p className="max-w-sm text-center text-lg text-red-600">{error}</p>}

      <button
        type="button"
        onClick={cobrar}
        disabled={!canCharge}
        className="w-full max-w-sm rounded-2xl bg-green-600 py-5 text-2xl font-bold text-white disabled:bg-neutral-300 disabled:text-neutral-500 dark:disabled:bg-neutral-800"
      >
        {busy ? "Creando cobro…" : `Cobrar ${cents > 0 ? formatMXN(cents) : ""}`}
      </button>

      <div className="mt-auto w-full">
        <NavBar />
      </div>
    </main>
  );
}
