"use client";

import { useEffect, useRef, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { formatMXN, spokenAmount } from "@/lib/money";
import { announce, unlockSpeech } from "@/lib/speech";

type Item = { id: number; amountCents: number; trackingKey: string | null; paidAt: string };

const POLL_MS = 3000;

/** Modo bocina: pantalla despierta que anuncia cada pago que entra (incluido el QR fijo). */
export default function BocinaPage() {
  const [active, setActive] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const lastId = useRef<number | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);

  async function activar() {
    unlockSpeech();
    try {
      wakeLock.current = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      /* Wake Lock no disponible: la pantalla podría apagarse */
    }
    setActive(true);
  }

  // Al volver a la pestaña, el Wake Lock se libera: se vuelve a pedir.
  useEffect(() => {
    if (!active) return;
    const onVis = async () => {
      if (document.visibilityState === "visible") {
        try {
          wakeLock.current = (await navigator.wakeLock?.request("screen")) ?? null;
        } catch {}
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void wakeLock.current?.release();
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      try {
        const q = lastId.current === null ? "" : `?after=${lastId.current}`;
        const res = await fetch(`/api/payments${q}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Sin conexión");
        const data = (await res.json()) as { lastId: number; items: Item[] };
        if (stop) return;
        lastId.current = data.lastId;
        for (const it of data.items) announce(`Recibiste ${spokenAmount(it.amountCents)}`);
        if (data.items.length) setItems((prev) => [...data.items.reverse(), ...prev].slice(0, 30));
        setError(null);
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Error");
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    }
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [active]);

  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 pt-8">
      <h1 className="text-3xl font-bold">Modo bocina</h1>
      {!active ? (
        <button onClick={activar} className="rounded-2xl bg-green-600 px-10 py-6 text-2xl font-bold text-white">
          Activar bocina 🔊
        </button>
      ) : (
        <p className="text-xl text-green-700 dark:text-green-400">Escuchando pagos… deja esta pantalla abierta.</p>
      )}
      {error && <p className="text-red-600">{error}</p>}
      <ul className="w-full max-w-sm divide-y divide-neutral-200 dark:divide-neutral-800">
        {items.map((it) => (
          <li key={it.id} className="flex justify-between py-3 text-2xl">
            <span className="tabular-nums">
              {new Date(it.paidAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <span className="font-bold tabular-nums">{formatMXN(it.amountCents)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto w-full">
        <NavBar />
      </div>
    </main>
  );
}
