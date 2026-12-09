"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/**
 * Renderiza el `qrString` de pey tal cual (sin parsearlo).
 * pey recomienda corrección M, negro sobre blanco y borde 4.
 *
 * Se dibuja como imagen (no como <canvas>): `QRCode.toCanvas` fija el ancho y alto en píxeles,
 * y en pantallas angostas el ancho se encogía pero el alto no, así que el QR se deformaba.
 * La imagen se escala proporcionalmente: nunca más ancha que `size` ni que su contenedor.
 */
export function QrDisplay({ value, size = 320 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: size * 2, // doble resolución para pantallas retina e impresión nítida
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch((e: unknown) => console.error("QR", e));
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div className="aspect-square w-full bg-white" style={{ maxWidth: size }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- data URL generada en el cliente
        <img
          src={src}
          width={size}
          height={size}
          alt="Código QR de CoDi para pagar"
          className="block h-auto w-full"
          style={{ imageRendering: "pixelated" }}
        />
      )}
    </div>
  );
}
