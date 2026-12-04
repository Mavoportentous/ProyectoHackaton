import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { webhookEvents } from "@/lib/db/schema";
import { confirmAndRecord } from "@/lib/pey/process";
import { isCodiPaymentEvent } from "@/lib/pey/types";
import { InvalidWebhookError, readWebhookHeaders, verifyPeyWebhook } from "@/lib/pey/webhook";

// Pipeline: cuerpo crudo → firma → dedupe por webhook-id → confirmar con API → 200.
// Se procesa en la misma petición porque es corto e idempotente.
export async function POST(req: Request): Promise<Response> {
  const raw = await req.text(); // NO usar req.json() antes de verificar
  const headers = readWebhookHeaders(req.headers);

  let event;
  try {
    event = verifyPeyWebhook(raw, headers, process.env.PEY_WEBHOOK_SECRET ?? "");
  } catch (e) {
    if (e instanceof InvalidWebhookError) return new Response(null, { status: 401 });
    console.error("webhook: error de configuración", e instanceof Error ? e.message : e);
    return new Response(null, { status: 500 });
  }

  const webhookId = headers.id!;
  await db()
    .insert(webhookEvents)
    .values({ webhookId, type: event.type, payload: event })
    .onConflictDoNothing({ target: webhookEvents.webhookId });

  // Se decide por "¿ya se procesó?", no por "¿ya existía?".
  const [row] = await db()
    .select({ processedAt: webhookEvents.processedAt })
    .from(webhookEvents)
    .where(eq(webhookEvents.webhookId, webhookId));
  if (row?.processedAt) return new Response(null, { status: 200 });

  try {
    if (isCodiPaymentEvent(event)) {
      const ok = await confirmAndRecord(event);
      if (!ok) {
        await db().update(webhookEvents).set({ error: "La transacción aún no está PAID" }).where(eq(webhookEvents.webhookId, webhookId));
        return new Response(null, { status: 503 }); // pey reintenta
      }
    }
    // Otros tipos se guardan y se marcan procesados.
    await db()
      .update(webhookEvents)
      .set({ processedAt: new Date(), error: null })
      .where(eq(webhookEvents.webhookId, webhookId));
    return new Response(null, { status: 200 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("webhook: falló el procesamiento", webhookId, msg);
    await db().update(webhookEvents).set({ error: msg.slice(0, 500) }).where(eq(webhookEvents.webhookId, webhookId));
    return new Response(null, { status: 500 }); // pey reintenta
  }
}
