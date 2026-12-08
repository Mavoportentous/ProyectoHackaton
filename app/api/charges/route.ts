import { db } from "@/lib/db";
import { charges } from "@/lib/db/schema";
import { centsToPesos } from "@/lib/money";
import { getPeyClient, PeyError } from "@/lib/pey/client";

const QR_EXPIRATION = Number(process.env.PEY_QR_EXPIRATION ?? 600); // 360–900 s
const CONCEPT = process.env.MERCHANT_CONCEPT ?? "Compra en tienda";

type Body = { kind?: "qr" | "pn"; amountCents?: number; phone?: string };

/** Crea un cobro con QR o push. El POST a pey nunca se reintenta. */
export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as Body;
  const amountCents = Number(body.amountCents);

  if (body.kind !== "qr" && body.kind !== "pn") return bad("kind debe ser qr o pn");
  if (!Number.isInteger(amountCents) || amountCents < 1 || amountCents > 100_000_000) {
    return bad("Monto inválido");
  }
  const phone = (body.phone ?? "").replace(/\D/g, "");
  if (body.kind === "pn" && !/^[0-9]{10}$/.test(phone)) return bad("El celular debe tener 10 dígitos");

  const id = crypto.randomUUID();
  const numRef = String(Date.now() % 10_000_000); // 1–7 dígitos
  const amount = centsToPesos(amountCents);

  let client: ReturnType<typeof getPeyClient>;
  try {
    client = getPeyClient();
  } catch (e) {
    // Error de configuración (p. ej. falta PEY_API_KEY): responder JSON, nunca un 500 vacío.
    console.error("charges POST config", e instanceof Error ? e.message : e);
    return Response.json({ error: "Falta configurar pey en el servidor (PEY_API_KEY)." }, { status: 500 });
  }

  try {
    if (body.kind === "qr") {
      const qr = await client.createQr({
        amount,
        concept: CONCEPT,
        expiration: QR_EXPIRATION,
        numRef,
        metadata: { chargeId: id },
      });
      await db().insert(charges).values({
        id,
        kind: "qr",
        peyId: qr.id,
        amountCents,
        numRef,
        qrString: qr.qrString,
        expiresAt: new Date(Date.now() + QR_EXPIRATION * 1000),
      });
    } else {
      const pn = await client.createPushNotification({
        amount,
        phoneNumber: phone,
        concept: CONCEPT,
        expiration: 360,
        numRef,
        metadata: { chargeId: id },
      });
      await db().insert(charges).values({
        id,
        kind: "pn",
        peyId: pn.transactionId,
        amountCents,
        numRef,
        phone: phone.slice(-4), // solo los últimos 4 dígitos
        expiresAt: new Date(Date.now() + 360 * 1000),
      });
    }
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof PeyError) {
      console.error("pey error", e.type, e.status, "requestId:", e.requestId);
      return Response.json({ error: friendly(e), type: e.type, requestId: e.requestId }, { status: 502 });
    }
    const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    console.error("charges POST", detail);
    // Puede que pey sí haya creado el cobro (timeout): NO reintentar a ciegas.
    return Response.json(
      { error: "No se pudo confirmar el cobro. Revisa el corte antes de volver a cobrar.", detail },
      { status: 500 },
    );
  }
}

function bad(error: string) {
  return Response.json({ error }, { status: 400 });
}

function friendly(e: PeyError): string {
  switch (e.type) {
    case "INVALID_STATE":
      return "La cuenta CoDi todavía no está activa.";
    case "INVALID_AMOUNT":
      return "pey rechazó el monto.";
    case "SERVICE_UNAVAILABLE":
    case "FLAGS_UNAVAILABLE":
      return "CoDi no está disponible en este momento. Intenta en un minuto.";
    default:
      return "pey rechazó el cobro.";
  }
}
