"use client";

import { useEffect, useState } from "react";

export function Countdown({ until, onDone }: { until: string; onDone?: () => void }) {
  const target = new Date(until).getTime();
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));

  useEffect(() => {
    const t = setInterval(() => {
      const ms = Math.max(0, target - Date.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(t);
        onDone?.();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [target, onDone]);

  const s = Math.ceil(left / 1000);
  const mm = String(Math.floor(s / 60));
  const ss = String(s % 60).padStart(2, "0");
  return (
    <span className="tabular-nums" aria-live="off">
      {mm}:{ss}
    </span>
  );
}
