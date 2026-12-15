// Verificación anti-capturas: ¿de verdad llegó un pago por este monto?
// Se busca entre los pagos confirmados con pey (los del corte del día).

/** Convierte lo que escribe el encargado ("85", "85.50", "85,5", "$1,250.00") a centavos. null si no es un monto válido. */
export function parseAmountToCents(input: string): number | null {
  let s = input.trim().replace(/\$/g, "").replace(/\s/g, "");
  if (!s) return null;
  // "1,250.50" → miles con coma; "85,50" → coma decimal.
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 ? cents : null;
}

export type VerifiablePayment = { transactionId: string; amountCents: number; trackingKey: string | null; paidAt: string };

/** Pagos con exactamente ese monto, del más reciente al más viejo. */
export function findPaymentsByAmount<T extends VerifiablePayment>(items: T[], amountCents: number): T[] {
  return items.filter((it) => it.amountCents === amountCents).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
}
