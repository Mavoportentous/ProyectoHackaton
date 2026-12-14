import { desc, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { charges, payments } from "@/lib/db/schema";
import { reconcileCharge } from "@/lib/pey/process";

/** Estado del cobro para el polling de la pantalla (cada ~2 s). Consulta TU base, no a pey. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/charges/[id]">): Promise<Response> {
  const { id } = await ctx.params;
  const [charge] = await db().select().from(charges).where(eq(charges.id, id)).limit(1);
  if (!charge) return Response.json({ error: "No existe" }, { status: 404 });

  let status = charge.status;
  // Venció sin webhook: se pregunta a pey una sola vez antes de darlo por expirado.
  if (status === "pending" && charge.expiresAt && charge.expiresAt.getTime() < Date.now()) {
    try {
      status = await reconcileCharge(charge);
    } catch (e) {
      console.error("reconcile en polling", e instanceof Error ? e.message : e);
    }
  }

  const [payment] =
    status === "paid"
      ? await db().select().from(payments).where(eq(payments.chargeId, id)).orderBy(desc(payments.id)).limit(1)
      : [];

  return Response.json({
    id: charge.id,
    kind: charge.kind,
    status,
    amountCents: charge.amountCents,
    qrString: charge.qrString,
    phoneLast4: charge.phone,
    expiresAt: charge.expiresAt?.toISOString() ?? null,
    payment: payment
      ? {
          transactionId: payment.transactionId,
          amountCents: payment.amountCents,
          trackingKey: payment.trackingKey,
          paidAt: payment.paidAt.toISOString(),
        }
      : null,
  });
}
