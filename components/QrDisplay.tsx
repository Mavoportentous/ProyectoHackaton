"use client";

import QRCode from "qrcode";
import { useEffect, useRef } from "react";

/**
 * Renderiza el `qrString` de pey tal cual (sin parsearlo).
 * pey recomienda corrección M, negro sobre blanco y borde 4.
 */
export function QrDisplay({ value, size = 320 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    QRCode.toCanvas(ref.current, value, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: size,
      color: { dark: "#000000", light: "#ffffff" },
    }).catch((e: unknown) => console.error("QR", e));
  }, [value, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="rounded-xl bg-white"
      style={{ width: size, height: size, maxWidth: "100%" }}
      aria-label="Código QR de CoDi para pagar"
      role="img"
    />
  );
}
