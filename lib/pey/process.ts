import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { charges, payments, type Charge } from "@/lib/db/schema";
import { pesosToCents } from "@/lib/money";
import { getPeyClient } from "./client";
import type { CodiPaymentEvent, Transaction } from "./types";

/**
 * El webhook es la señal; el API es la verdad.
 * Confirma la transacción con GET /transaction/{id} y la registra de forma idempotente.
 * Devuelve false si todavía no está PAID (el webhook responde 5xx para que pey reintente).
 */
export async function confirmAndRecord(event: CodiPaymentEvent): Promise<boolean> {
  const tx = await getPeyClient().getTransaction(event.transactionId);
  if (tx.status !== "PAID") return false;

  const peyId = event.type === "codi.qr.payment_received" ? event.codiQrId : event.transactionId;
  const [charge] = await db().select().from(charges).where(eq(charges.peyId, peyId)).limit(1);

  await recordPayment(tx, charge ?? null);
  return true;
}

/** Inserta el pago (único por transactionId) y marca el cobro como pagado. */
export async function recordPayment(tx: Transaction, charge: Charge | null): Promise<void> {
  const paidAtSec = tx.datePaid ?? Math.floor(Date.now() / 1000);

  await db()
    .insert(payments)
    .values({
      transactionId: tx.id,
      chargeId: charge?.id ?? null,
      amountCents: pesosToCents(tx.amount),
      trackingKey: tx.metadata?.trackingKey ?? null,
      paidAt: new Date(paidAtSec * 1000),
      raw: tx,
    })
    .onConflictDoNothing({ target: payments.transactionId });

  // El QR fijo recibe muchos pagos: se queda "pending" para siempre.
  if (charge && charge.kind !== "fixed" && charge.status !== "paid") {
    await db().update(charges).set({ status: "paid" }).where(eq(charges.id, charge.id));
  }
}

/**
 * Revisa en pey un cobro pendiente. Se usa cuando un cobro venció sin webhook
 * y al abrir el corte del día.
 */
export async function reconcileCharge(charge: Charge): Promise<Charge["status"]> {
  const client = getPeyClient();

  if (charge.kind === "pn") {
    const tx = await client.getTransaction(charge.peyId);
    if (tx.status === "PAID") {
      await recordPayment(tx, charge);
      return "paid";
    }
  } else {
    // qr y fixed: un QR puede tener varios pagos.
    let anyPaid = false;
    for await (const tx of client.paginate(`/transaction/codi/qr/${encodeURIComponent(charge.peyId)}`, 5)) {
      if (tx.status === "PAID") {
        await recordPayment(tx, charge);
        anyPaid = true;
      }
    }
    if (charge.kind === "fixed") return "pending";
    if (anyPaid) return "paid";
  }

  const expired = charge.expiresAt && charge.expiresAt.getTime() < Date.now();
  if (expired) {
    await db()
      .update(charges)
      .set({ status: "expired" })
      .where(and(eq(charges.id, charge.id), eq(charges.status, "pending")));
    return "expired";
  }
  return "pending";
}

/** Concilia todos los cobros pendientes y el QR fijo. */
export async function reconcileAll(): Promise<{ checked: number; errors: number }> {
  const pending = await db()
    .select()
    .from(charges)
    .where(inArray(charges.status, ["pending"]));
  let errors = 0;
  for (const ch of pending) {
    try {
      await reconcileCharge(ch);
    } catch (e) {
      errors++;
      console.error("reconcile falló", ch.id, e instanceof Error ? e.message : e);
    }
  }
  return { checked: pending.length, errors };
}
