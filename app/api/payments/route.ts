import { asc, desc, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { payments } from "@/lib/db/schema";

/**
 * Pagos nuevos para "Escuchar pagos" (<ListenProvider>).
 * GET /api/payments?after=<id>  → pagos con id mayor.
 * Sin `after` devuelve solo el último id, para empezar a escuchar desde "ahora".
 */
export async function GET(req: Request): Promise<Response> {
  const after = new URL(req.url).searchParams.get("after");

  if (after === null || !/^\d+$/.test(after)) {
    const [last] = await db().select({ id: payments.id }).from(payments).orderBy(desc(payments.id)).limit(1);
    return Response.json({ lastId: last?.id ?? 0, items: [] });
  }

  const items = await db()
    .select({
      id: payments.id,
      transactionId: payments.transactionId,
      amountCents: payments.amountCents,
      trackingKey: payments.trackingKey,
      paidAt: payments.paidAt,
    })
    .from(payments)
    .where(gt(payments.id, Number(after)))
    .orderBy(asc(payments.id))
    .limit(20);

  return Response.json({ lastId: items.at(-1)?.id ?? Number(after), items });
}
