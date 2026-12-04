import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { charges } from "@/lib/db/schema";
import { getPeyClient, PeyError } from "@/lib/pey/client";

/** Devuelve el QR fijo de mostrador si ya existe. */
export async function GET(): Promise<Response> {
  const [fixed] = await db()
    .select()
    .from(charges)
    .where(eq(charges.kind, "fixed"))
    .orderBy(desc(charges.createdAt))
    .limit(1);
  return Response.json({ qr: fixed ? { id: fixed.id, qrString: fixed.qrString } : null });
}

/** Crea el QR fijo: monto libre (amount 0) y sin expiración (expiration 0). */
export async function POST(): Promise<Response> {
  const id = crypto.randomUUID();
  try {
    const qr = await getPeyClient().createQr({
      amount: 0,
      expiration: 0,
      concept: process.env.MERCHANT_CONCEPT ?? "Compra en tienda",
      metadata: { chargeId: id, fixed: true },
    });
    await db().insert(charges).values({
      id,
      kind: "fixed",
      peyId: qr.id,
      amountCents: 0,
      qrString: qr.qrString,
    });
    return Response.json({ qr: { id, qrString: qr.qrString } }, { status: 201 });
  } catch (e) {
    if (e instanceof PeyError) {
      console.error("pey error", e.type, e.status, "requestId:", e.requestId);
      return Response.json({ error: "pey rechazó el QR fijo.", type: e.type }, { status: 502 });
    }
    throw e;
  }
}
