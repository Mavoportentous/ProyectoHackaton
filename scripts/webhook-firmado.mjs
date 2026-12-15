#!/usr/bin/env node
// Manda webhooks de pey FIRMADOS a tu servidor (no hay sandbox de pey).
// Sirve para probar la verificación de firma, el rechazo de firmas falsas y el descarte de repetidos.
//
// Uso (con `npm run dev` corriendo en otra terminal):
//   npm run webhook:prueba
//   npm run webhook:prueba -- --tx <transactionId real> --idc <IDC del QR>     (re-procesa un pago real: idempotente)
//   npm run webhook:prueba -- --tipo pn --tx <transactionId real>
//   npm run webhook:prueba -- --url https://proyecto-hackaton-six.vercel.app/api/webhooks/pey   (solo prueba la firma falsa)
//
// Lee PEY_WEBHOOK_SECRET de .env.local. Nunca imprime el secreto.

import { createHmac, randomUUID } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .reduce((acc, cur, i, all) => (cur.startsWith("--") ? [...acc, [cur.slice(2), all[i + 1] ?? ""]] : acc), []),
);

const url = args.url || "http://localhost:3000/api/webhooks/pey";
const tipo = args.tipo === "pn" ? "pn" : "qr";
const transactionId = args.tx || `tx_prueba_${Date.now()}`;
const secret = process.env.PEY_WEBHOOK_SECRET ?? "";
const remoto = !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(url);

if (!secret && !remoto) {
  console.error("Falta PEY_WEBHOOK_SECRET en .env.local (el mismo que tiene tu servidor).");
  process.exit(1);
}

function firmar(body, id, ts) {
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const sig = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64");
  return `v1,${sig}`;
}

const evento =
  tipo === "qr"
    ? { type: "codi.qr.payment_received", transactionId, codiQrId: args.idc || "idc_prueba" }
    : { type: "codi.pn.payment_received", transactionId };
const body = JSON.stringify(evento);

async function enviar(nombre, headers, esperado) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
  const ok = esperado.includes(res.status);
  console.log(`${ok ? "✔" : "✘"} ${nombre}: ${res.status} (esperado ${esperado.join(" o ")})`);
  return ok;
}

console.log(`Webhook ${evento.type} → ${url}\ntransactionId: ${transactionId}\n`);

const ts = String(Math.floor(Date.now() / 1000));
const resultados = [];

// 1. Firma falsa: siempre 401, también en producción.
resultados.push(await enviar("Firma falsa", { "webhook-id": `msg_${randomUUID()}`, "webhook-timestamp": ts, "webhook-signature": "v1,firmafalsa" }, [401]));

// 2. Timestamp viejo (más de 5 min): 401 aunque la firma sea correcta.
if (secret) {
  const viejo = String(Number(ts) - 3600);
  const id = `msg_${randomUUID()}`;
  resultados.push(await enviar("Timestamp de hace 1 h", { "webhook-id": id, "webhook-timestamp": viejo, "webhook-signature": firmar(body, id, viejo) }, [401]));
}

if (remoto) {
  console.log("\nServidor remoto: solo se prueban firmas inválidas (no se mandan webhooks válidos a producción).");
} else {
  // 3. Firma válida. El servidor confirma con GET /transaction/{id} en pey:
  //    - con un transactionId real y pagado → 200 (y no duplica el pago: es idempotente);
  //    - con uno inventado → pey no lo encuentra → 500 o 503, y el error queda en webhook_events.
  const id = `msg_${randomUUID()}`;
  const headers = { "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": firmar(body, id, ts) };
  const esperado = args.tx ? [200] : [500, 503];
  resultados.push(await enviar("Firma válida", headers, esperado));

  // 4. Mismo webhook-id otra vez: si el primero se procesó, responde 200 sin volver a procesar.
  if (args.tx) resultados.push(await enviar("Mismo webhook-id (repetido)", headers, [200]));
  else console.log("  (con un transactionId inventado, pey no confirma el pago: es lo esperado. Usa --tx con uno real para ver el 200.)");
}

const fallas = resultados.filter((r) => !r).length;
console.log(fallas ? `\n${fallas} prueba(s) no dieron lo esperado.` : "\nTodo como se esperaba.");
process.exit(fallas ? 1 : 0);
