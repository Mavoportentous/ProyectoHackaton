// Internamente todo va en centavos enteros. pey recibe y devuelve pesos con decimales.

export const pesosToCents = (pesos: number) => Math.round(pesos * 100);
export const centsToPesos = (cents: number) => Math.round(cents) / 100;

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

/** 8550 → "$85.50" */
export function formatMXN(cents: number): string {
  return mxn.format(centsToPesos(cents));
}

/** 8550 → "85 pesos con 50 centavos"; 100 → "1 peso"; 50 → "50 centavos" */
export function spokenAmount(cents: number): string {
  const pesos = Math.floor(cents / 100);
  const centavos = cents % 100;
  const p = pesos === 1 ? "1 peso" : `${pesos.toLocaleString("es-MX")} pesos`;
  const c = centavos === 1 ? "1 centavo" : `${centavos} centavos`;
  if (pesos === 0 && centavos > 0) return c;
  if (centavos === 0) return p;
  return `${p} con ${c}`;
}

/**
 * Lógica del teclado: los dígitos entran como en una terminal bancaria.
 * "8","5","5","0" → 8550 centavos ($85.50). Tope de $99,999.99.
 */
export function keypadPress(current: number, key: string): number {
  if (key === "back") return Math.floor(current / 10);
  if (key === "clear") return 0;
  if (key === "00") return keypadPress(keypadPress(current, "0"), "0");
  if (!/^[0-9]$/.test(key)) return current;
  const next = current * 10 + Number(key);
  return next > 9_999_999 ? current : next;
}

/** Teclado de la app aplicado al celular del cliente (10 dígitos, sin teclado del sistema). */
export function phonePress(current: string, key: string): string {
  if (key === "back") return current.slice(0, -1);
  if (key === "clear") return "";
  if (key === "00") return phonePress(phonePress(current, "0"), "0");
  if (!/^[0-9]$/.test(key) || current.length >= 10) return current;
  return current + key;
}
