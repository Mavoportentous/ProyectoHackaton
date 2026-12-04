import { describe, expect, it } from "vitest";
import { InvalidWebhookError, signPeyWebhook, verifyPeyWebhook } from "@/lib/pey/webhook";

const SECRET = "whsec_" + Buffer.from("secreto-de-prueba-32-bytes-1234567").toString("base64");
const body = JSON.stringify({
  type: "codi.qr.payment_received",
  transactionId: "01JTX0000000000000000000AA",
  codiQrId: "35a13c183a",
  amount: 85.5,
});

function headersOf(h: Record<string, string>) {
  return { id: h["webhook-id"], timestamp: h["webhook-timestamp"], signature: h["webhook-signature"] };
}

describe("verifyPeyWebhook", () => {
  it("acepta una firma válida", () => {
    const h = signPeyWebhook(body, SECRET, "msg_1");
    const event = verifyPeyWebhook(body, headersOf(h), SECRET);
    expect(event.type).toBe("codi.qr.payment_received");
  });

  it("rechaza un cuerpo alterado", () => {
    const h = signPeyWebhook(body, SECRET, "msg_2");
    expect(() => verifyPeyWebhook(body + " ", headersOf(h), SECRET)).toThrow(InvalidWebhookError);
  });

  it("rechaza un timestamp viejo", () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    const h = signPeyWebhook(body, SECRET, "msg_3", old);
    expect(() => verifyPeyWebhook(body, headersOf(h), SECRET)).toThrow(InvalidWebhookError);
  });

  it("acepta si alguna de varias firmas es válida (rotación de secreto)", () => {
    const h = signPeyWebhook(body, SECRET, "msg_4");
    const sig = `v1,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA= ${h["webhook-signature"]}`;
    expect(() => verifyPeyWebhook(body, { ...headersOf(h), signature: sig }, SECRET)).not.toThrow();
  });

  it("rechaza si faltan headers", () => {
    expect(() => verifyPeyWebhook(body, { id: null, timestamp: null, signature: null }, SECRET)).toThrow(
      InvalidWebhookError,
    );
  });

  it("rechaza una firma hecha con otro secreto", () => {
    const other = "whsec_" + Buffer.from("otro-secreto-totalmente-distinto!!").toString("base64");
    const h = signPeyWebhook(body, other, "msg_5");
    expect(() => verifyPeyWebhook(body, headersOf(h), SECRET)).toThrow(InvalidWebhookError);
  });
});
