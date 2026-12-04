import { createHmac, timingSafeEqual } from "node:crypto";
import type { PeyWebhookEvent } from "./types";

export class InvalidWebhookError extends Error {}

export interface WebhookHeaders {
  id: string | null | undefined; // webhook-id
  timestamp: string | null | undefined; // webhook-timestamp
  signature: string | null | undefined; // webhook-signature
}

/**
 * Verificación Standard Webhooks sin dependencias.
 * `rawBody` debe ser el cuerpo EXACTO recibido (req.text()), nunca JSON re-serializado.
 */
export function verifyPeyWebhook(
  rawBody: string,
  headers: WebhookHeaders,
  secret: string,
  toleranceSeconds = 300,
  nowSeconds = Date.now() / 1000,
): PeyWebhookEvent {
  const { id, timestamp, signature } = headers;
  if (!secret) throw new Error("PEY_WEBHOOK_SECRET no está configurado");
  if (!id || !timestamp || !signature) throw new InvalidWebhookError("Faltan headers del webhook");
  if (!/^\d+$/.test(timestamp) || Math.abs(nowSeconds - Number(timestamp)) > toleranceSeconds) {
    throw new InvalidWebhookError("Timestamp fuera de tolerancia");
  }

  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  if (key.length === 0) throw new InvalidWebhookError("El secreto no es base64 válido");

  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();

  const valid = signature
    .trim()
    .split(" ")
    .some((part) => {
      const [version, sig] = part.split(",", 2);
      if (version !== "v1" || !sig) return false;
      const given = Buffer.from(sig, "base64");
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
  if (!valid) throw new InvalidWebhookError("Firma inválida");

  return JSON.parse(rawBody) as PeyWebhookEvent;
}

export function readWebhookHeaders(h: Headers): WebhookHeaders {
  return {
    id: h.get("webhook-id"),
    timestamp: h.get("webhook-timestamp"),
    signature: h.get("webhook-signature"),
  };
}

/** Genera headers válidos. Sirve para pruebas locales (no hay sandbox). */
export function signPeyWebhook(
  payload: string,
  secret: string,
  id = `msg_${Date.now()}`,
  timestamp = Math.floor(Date.now() / 1000),
) {
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const sig = createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": String(timestamp),
    "webhook-signature": `v1,${sig}`,
  };
}
