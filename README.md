# Pagado

Caja de voz con CoDi® para tienditas. El vendedor escribe el monto, muestra un QR CoDi (o manda un cobro al celular del cliente) y, cuando pey confirma el pago, el teléfono dice en voz alta: **"Recibiste 85 pesos con 50 centavos"**.

Proyecto para el Hackatón México 2026. Usa el API de [pey](https://pey.mx/api-codi). No es un producto oficial de pey, CoDi ni Banxico.

## Stack

Next.js 16 (App Router) + TypeScript · Neon Postgres + Drizzle · Tailwind · `qrcode` · Web Speech API · Wake Lock API · Vercel.

> Next 16 renombró `middleware.ts` a **`proxy.ts`**. La protección con PIN vive ahí.

## Arranque local

```bash
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
# llena DATABASE_URL, SESSION_SECRET, APP_PIN (y las claves de pey cuando las tengas)
npm run db:push                # crea las tablas en Neon
npm run dev                    # http://localhost:3000
```

Pruebas (sin sandbox de pey: todo con HTTP falso y firmas generadas localmente):

```bash
npm test
npm run typecheck
```

## Deploy en Vercel

1. Sube el repo a GitHub e impórtalo en Vercel.
2. En **Settings → Environment Variables** agrega las mismas variables de `.env.example`.
3. Despliega. La URL del webhook para el portal de pey será:
   `https://<tu-proyecto>.vercel.app/api/webhooks/pey`
4. En portal.mipey.mx → engrane de la API key → Webhook → pega la URL y guarda el secreto (`whsec_…`) en `PEY_WEBHOOK_SECRET`.

## Cómo usa el API de pey

| Funcionalidad | Endpoint de pey |
|---|---|
| Cobro con QR (monto fijo, expira en 6–15 min) | `POST /codi/qr` |
| Cobro al celular del cliente | `POST /codi/pn` |
| QR fijo de mostrador (monto libre, no expira) | `POST /codi/qr` con `amount: 0`, `expiration: 0` |
| Reacción al pago | Webhooks `codi.qr.payment_received` / `codi.pn.payment_received` (Standard Webhooks, HMAC-SHA256) |
| Confirmación antes de anunciar | `GET /transaction/{id}` |
| Conciliación (cobros vencidos sin webhook, corte del día) | `GET /transaction/codi/qr/{idc}`, `GET /transaction/{id}` |

Reglas que sigue el código:
- El webhook es la señal; el API es la verdad. Solo se anuncia un pago que `GET /transaction/{id}` reporta como `PAID`.
- Deduplicación por `webhook-id` (tabla `webhook_events`) y por `transactionId` (único en `payments`).
- Los `POST` a pey nunca se reintentan: el API no tiene idempotency key.
- Montos internos en centavos enteros; se convierten a pesos al llamar al API.

## Estructura

```
app/
  page.tsx               Teclado para cobrar (QR o push)
  cobro/[id]/            QR a pantalla completa, espera y celebración con voz
  bocina/                Modo bocina: anuncia todos los pagos (Wake Lock)
  cartel/                QR fijo de mostrador, imprimible
  corte/                 Corte del día + CSV
  login/                 PIN del comercio
  api/charges            Crear cobro / consultar estado
  api/payments           Pagos nuevos (modo bocina)
  api/webhooks/pey       Webhook firmado
  api/reconcile          Conciliación con pey
  api/corte              Corte del día (JSON o CSV)
  api/fixed-qr           QR fijo de monto libre
lib/pey/                 Cliente, tipos, verificador de webhooks, procesamiento
lib/db/                  Schema de Drizzle y conexión a Neon
lib/money.ts             Centavos ↔ pesos, monto hablado
lib/speech.ts            Voz es-MX, desbloqueo en iOS, vibración
proxy.ts                 Protege todo con PIN excepto el webhook
```

## Pendientes conocidos

- `public/sounds/caja.mp3`: sonido de respaldo cuando no hay voz.
- Íconos PNG 192/512 para la PWA.
- Web Push en segundo plano (roadmap).

## Declaración de componentes de terceros

Next.js, React, Drizzle ORM, @neondatabase/serverless, qrcode, Tailwind CSS, Vitest (licencias MIT/Apache-2.0). El cliente y el verificador de webhooks se basan en la referencia MIT de [pey-skill-codi](https://github.com/danterobles/pey-skill-codi).
