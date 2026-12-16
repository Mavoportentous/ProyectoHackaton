"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRightIcon } from "@/components/icons";
import { Keypad } from "@/components/Keypad";
import { NavBar } from "@/components/NavBar";
import { ONBOARDED_STORAGE_KEY, Onboarding } from "@/components/Onboarding";
import { ErrorNote } from "@/components/StatusIcon";
import { formatMXN, keypadPress, phonePress } from "@/lib/money";
import { unlockSpeech } from "@/lib/speech";

// Tiempo máximo para crear un cobro. El servidor espera a pey hasta 20 s; después se libera el botón.
const CREATE_TIMEOUT_MS = 30_000;

const noSubscribe = () => () => {};
function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_STORAGE_KEY) !== null;
  } catch {
    return true;
  }
}

export default function CobrarPage() {
  const router = useRouter();
  const [cents, setCents] = useState(0);
  const [mode, setMode] = useState<"qr" | "pn">("qr");
  const [phone, setPhone] = useState("");
  // A qué campo escribe el teclado de la app. El teclado de Android/iOS nunca se abre en Cobrar.
  const [target, setTarget] = useState<"amount" | "phone">("amount");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Primer uso: bienvenida con tres tarjetas (se puede volver a ver con "¿Cómo funciona?").
  const onboarded = useSyncExternalStore(noSubscribe, readOnboarded, () => true);
  const [introOpen, setIntroOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const showIntro = introOpen || (!onboarded && !introDone);
  const setShowIntro = (open: boolean) => {
    setIntroOpen(open);
    if (!open) setIntroDone(true);
  };

  // Formulario limpio cada vez que se muestra Cobrar. Con Cache Components, Next guarda esta pantalla
  // oculta (con su estado) al ir a /cobro/[id] y la restaura al volver: antes regresaba con
  // "Creando cobro…" y el botón bloqueado. React vuelve a correr este efecto en cada regreso.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- reinicio intencional al volver a la pantalla */
    setBusy(false);
    setCents(0);
    setMode("qr");
    setPhone("");
    setTarget("amount");
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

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
        signal: AbortSignal.timeout(CREATE_TIMEOUT_MS),
      });
      // Un 500 del servidor puede venir sin cuerpo: no asumir que hay JSON.
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string; detail?: string };
      if (!res.ok) {
        const msg = data.error ?? `No se pudo crear el cobro (error ${res.status}).`;
        throw new Error(data.detail ? `${msg} [${data.detail}]` : msg);
      }
      router.push(`/cobro/${data.id}`);
    } catch (e) {
      // Sin respuesta a tiempo: el cobro pudo crearse en pey. Nunca se reintenta solo.
      const timedOut = e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError");
      setError(
        timedOut
          ? "No hubo respuesta a tiempo. El cobro pudo haberse creado: antes de volver a cobrar, confirma con el cliente si le llegó."
          : e instanceof Error
            ? e.message
            : "Error",
      );
      setBusy(false);
    }
  }

  function chooseMode(m: "qr" | "pn") {
    setMode(m);
    // Al elegir "Al celular" con el monto ya escrito, el teclado pasa al número del cliente.
    setTarget(m === "pn" && cents > 0 ? "phone" : "amount");
  }

  function onKey(k: string) {
    if (mode === "pn" && target === "phone") setPhone((p) => phonePress(p, k));
    else setCents((c) => keypadPress(c, k));
  }

  const phoneOk = /^[0-9]{10}$/.test(phone);
  const editingAmount = mode === "qr" || target === "amount";
  const canCharge = cents > 0 && !busy && (mode === "qr" || phoneOk);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
      <AppHeader subtitle="Caja de cobro por voz · CoDi" />

      <div className="flex items-center justify-between gap-3 border-b border-line py-2">
        <p className="text-sm text-muted">Para quien cobra. Tu cliente paga con la app de su banco.</p>
        <button
          type="button"
          onClick={() => setShowIntro(true)}
          className="shrink-0 font-mono text-xs font-medium uppercase tracking-wider underline underline-offset-4"
        >
          ¿Cómo funciona?
        </button>
      </div>

      {/* En "Al celular" el monto se puede tocar para volver a editarlo con el teclado de la app. */}
      <button
        type="button"
        onClick={() => setTarget("amount")}
        disabled={mode === "qr"}
        aria-pressed={mode === "pn" ? editingAmount : undefined}
        className={`my-3 flex flex-col items-center gap-2 border-2 py-3 ${
          mode === "pn" && editingAmount ? "border-ink" : "border-transparent"
        }`}
      >
        <span className="label">{mode === "pn" && !editingAmount ? "Monto a cobrar · toca para cambiarlo" : "Monto a cobrar"}</span>
        <span className="amount text-7xl" aria-live="polite">
          {formatMXN(cents)}
        </span>
      </button>

      <div className="grid grid-cols-2 border border-ink" role="tablist" aria-label="Forma de cobro">
        {(["qr", "pn"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => chooseMode(m)}
            className={`py-3 font-mono text-sm uppercase tracking-wider ${mode === m ? "bg-ink text-paper" : "text-ink"}`}
          >
            {m === "qr" ? "Con QR" : "Al celular"}
          </button>
        ))}
      </div>

      {mode === "pn" && (
        <label className="mt-4 flex flex-col gap-1">
          <span className="label">
            Celular del cliente{target === "phone" ? " · escríbelo con el teclado de abajo" : " · toca para escribirlo"}
          </span>
          {/* inputMode="none": no abre el teclado del sistema (se escribe con el de la app); pegar un número sí funciona. */}
          <input
            inputMode="none"
            autoComplete="off"
            placeholder="10 dígitos"
            value={phone}
            onFocus={() => setTarget("phone")}
            onClick={() => setTarget("phone")}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            className={`bg-paper px-4 py-3 font-mono text-2xl tabular-nums tracking-widest caret-transparent outline-none placeholder:text-muted ${
              target === "phone" ? "border-2 border-ink" : "border border-line"
            }`}
          />
        </label>
      )}

      <div className="mt-4">
        <Keypad onKey={onKey} disabled={busy} />
      </div>

      {error && (
        <div className="mt-4 flex justify-center">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <button
        type="button"
        onClick={cobrar}
        disabled={!canCharge}
        className="mt-4 flex items-center justify-center gap-3 bg-ink py-5 text-xl font-bold uppercase tracking-wide text-paper disabled:opacity-30"
      >
        {busy ? (
          "Creando cobro…"
        ) : (
          <>
            Cobrar {cents > 0 ? formatMXN(cents) : ""} <ArrowRightIcon size={22} />
          </>
        )}
      </button>

      <div className="mt-auto pt-6">
        <NavBar />
      </div>

      <Onboarding open={showIntro} onClose={() => setShowIntro(false)} />
    </main>
  );
}
