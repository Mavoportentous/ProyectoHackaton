# MEMORY — Pagado (Hackatón México 2026)

Bitácora del proyecto: estado, decisiones y cambios. **Léela antes de empezar a trabajar y actualízala al terminar cada sesión.**
Las entradas nuevas van arriba en la bitácora. Horas en CDMX (UTC−6).

---

## Estado actual (actualizado: jue 3 dic 2026, 20:25)

| Área | Estado |
|---|---|
| Cuenta pey / API key | ⏳ Pendiente (Miguel) |
| Registro de CLABE + validación de producción | ⏳ Pendiente (Miguel). **Ruta crítica: ~5 días hábiles** |
| Registro en pey.build | ⏳ Pendiente (Miguel) |
| Postulación en el Portal del hackatón | ⏳ Hacer el vie 4 (cierra el 10 dic, 23:59) |
| Código base (scaffold + MVP) | ✅ Escrito; build, lint y 19 pruebas pasan |
| Base de datos Neon | ⏳ Pendiente crear, pegar `DATABASE_URL` y correr `npm run db:push` (`SESSION_SECRET` y `APP_PIN` ya están en `.env.local`) |
| Deploy en Vercel | ⏳ Pendiente |
| Webhook registrado en el portal de pey | ⏳ Pendiente (requiere deploy + API key) |
| Pruebas reales con $0.01 | ⏳ Pendiente (requiere CLABE activa) |
| Video, descripción, instrucciones de prueba | ⏳ Vie 11 |
| Entrega final | ⏳ Sáb 12 **antes del mediodía** (cierra 23:59) |

### Siguiente paso
1. Mandar la solicitud de CLABE / producción en portal.mipey.mx (si no se hizo hoy).
2. Vie 4: postular el proyecto en el Portal.
3. Crear Neon, llenar `.env.local`, `npm run db:push`, primer deploy en Vercel.
4. Script local que mande webhooks firmados al servidor para probar el flujo sin pey.

---

## Fechas clave (de las bases)
- **10 dic, 23:59:** cierre de Postulación (sin postulación no hay entrega).
- **12 dic, 23:59:** cierre de Entregas. No hay entregas tardías.
- 12–14 dic: evaluación (posible demo en vivo de hasta 20 min).
- Mantener la demo en línea hasta el 31 ene 2027.

## Requisitos que no se pueden olvidar
- Generar al menos un cobro CoDi con el API de pey **y reaccionar al resultado**. Debe funcionar **en producción**.
- Producción exige persona moral o persona física con actividad empresarial y CLABE propia.
- El nombre no puede parecer oficial de pey, CoDi ni Banxico ("usa CoDi" sí se permite).
- Entrega: descripción (≤500 palabras), demo pública (con PIN de prueba), video ≤3 min con un cobro completo, declaración de componentes de terceros, instrucciones de prueba (≤1,000 palabras), lista de integrantes.

---

## Decisiones técnicas
- **Stack:** Next.js 16.5 (App Router, Turbopack, Cache Components activado) + TypeScript, Neon Postgres + Drizzle (driver `neon-http`), Tailwind 4, `qrcode`, Web Speech API, Wake Lock API, Vercel.
- **Next 16 renombró `middleware.ts` a `proxy.ts`.** El PIN se valida ahí. Quedan fuera del proxy: `/login`, `/api/login`, `/api/webhooks/pey` y `/api/reconcile` (este último valida sesión o `CRON_SECRET` por su cuenta).
- **Cache Components:** las páginas que leen datos de runtime van dentro de `<Suspense>` (ver `app/cobro/[id]/page.tsx`, que pasa `params` como promesa a un componente cliente). No se puede usar `export const dynamic` ni `runtime` en el proxy.
- **Fuentes locales** con el paquete `geist` (no `next/font/google`): el build no depende de la red.
- **Un solo comercio y una sola API key** (modelo A de pey sin `bankAccountId`). Multi-comercio queda en el roadmap y antes hay que confirmar con legal@pey.mx que no cuenta como "cobro a favor de terceros".
- **Montos:** centavos enteros en la BD; se convierten a pesos con 2 decimales al llamar a pey.
- **El webhook se procesa en la misma petición** (corto e idempotente): cuerpo crudo → firma → dedupe por `webhook-id` → `GET /transaction/{id}` → si está `PAID` se registra el pago. Si aún no está `PAID` responde 503 para que pey reintente.
- **Nunca se reintenta un POST a pey** (no hay idempotency key). Los GET sí se reintentan ante 5xx.
- **QR con monto:** expira en `PEY_QR_EXPIRATION` (600 s por defecto; válido 360–900). **QR fijo:** `amount: 0`, `expiration: 0`, se queda en `pending` para siempre y acepta muchos pagos.
- **Polling:** la pantalla de cobro consulta `/api/charges/[id]` cada 2 s (nuestra BD, no pey). Si el cobro vence sin webhook, se consulta a pey una vez antes de marcarlo expirado.
- **Conciliación:** al abrir el corte (POST `/api/reconcile`) y con un cron diario de Vercel (`vercel.json`, 07:00 UTC).
- **Zona horaria del corte:** UTC−6 fijo (CDMX sin horario de verano desde 2022).
- **Voz en iOS:** `unlockSpeech()` se llama en el clic de "Cobrar" y de "Activar bocina". El respaldo es `/public/sounds/caja.mp3` (falta agregarlo).
- **Contrato de pey:** tomado de la referencia MIT `danterobles/pey-skill-codi` (OpenAPI 2026-10-20). Si algo falla, revisar la spec actual en https://docs.pey.mx/openapi.json.

## Variables de entorno (`.env.example`)
`PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `PEY_BASE_URL`, `PEY_QR_EXPIRATION`, `MERCHANT_CONCEPT`, `DATABASE_URL`, `APP_PIN`, `SESSION_SECRET` (≥32 caracteres), `CRON_SECRET`.

## Mapa del código
| Ruta | Qué hace |
|---|---|
| `app/page.tsx` | Teclado para cobrar con QR o al celular |
| `app/cobro/[id]/` | QR a pantalla completa, cuenta regresiva, celebración con voz |
| `app/bocina/` | Modo bocina: anuncia cada pago nuevo (Wake Lock) |
| `app/cartel/` | QR fijo de mostrador, imprimible |
| `app/corte/` | Corte del día y descarga de CSV |
| `app/login/` | PIN del comercio |
| `app/api/charges` | POST crea cobro (qr/pn) · `[id]` GET estado |
| `app/api/webhooks/pey` | Webhook firmado de pey |
| `app/api/payments` | Pagos nuevos para el modo bocina (`?after=<id>`) |
| `app/api/reconcile` | Conciliación con pey |
| `app/api/corte` | Corte del día en JSON o CSV (`?format=csv`) |
| `app/api/fixed-qr` | GET/POST del QR fijo |
| `lib/pey/` | `client.ts`, `types.ts`, `webhook.ts`, `process.ts` |
| `lib/db/` | `schema.ts` (charges, payments, webhook_events) e `index.ts` |
| `lib/money.ts` · `lib/speech.ts` · `lib/auth.ts` | Montos, voz y sesión |
| `proxy.ts` | Protección con PIN |
| `tests/` | Pruebas de webhook, cliente, montos y sesión |

## Comandos
```bash
npm run dev          # servidor local
npm test             # pruebas (vitest)
npm run typecheck    # next typegen + tsc
npm run lint
npm run build
npm run db:push      # crea/actualiza tablas en Neon
npm run db:studio    # explorar la BD
```

## Pendientes conocidos
- [ ] `public/sounds/caja.mp3` (sonido de respaldo).
- [ ] Íconos PNG 192 y 512 para la PWA.
- [ ] Script para enviar webhooks firmados a localhost (pruebas sin pey).
- [ ] Verificación anti-capturas: buscar un pago por monto y hora y mostrar la clave de rastreo.
- [ ] Pulido visual, estados de error (sin red, QR expirado) y letra grande (mar 8).
- [ ] Probar en iPhone y Android reales: voz, vibración, Wake Lock.
- [ ] Roadmap para el pitch: multi-comercio, Web Push en segundo plano, facturación.

---

## Bitácora de cambios

### 2026-12-03 (jue, noche) — Variables locales
- `.env.local`: se generaron `SESSION_SECRET` (43 caracteres) y un `APP_PIN` aleatorio de 6 dígitos.
- `npm run dev` arranca bien; login con PIN probado (401 con PIN malo, 200 con el bueno). Las rutas que leen la BD dan 500 hasta que haya `DATABASE_URL`.
- Falta: crear la base en Neon (región AWS US East 1, igual que Vercel `iad1`), pegar la cadena pooled y correr `npm run db:push`.

### 2026-12-03 (jue) — Arranque
- Se eligió la idea "Pagado" (caja de voz con CoDi para tienditas). Plan completo en el Project: `claude/plan-pagado.md`.
- Se generó el proyecto con `create-next-app` (Next 16.5) en `E:\LMK\ProyectoHackaton`.
- Se escribió el MVP base: cliente de pey, verificador de webhooks, schema de Drizzle, rutas API, proxy con PIN y las páginas de cobro, bocina, cartel, corte y login.
- Se cambiaron las fuentes de Google por el paquete local `geist`.
- Verificado en la nube: `tsc` ✅, `eslint` ✅, `vitest` 19/19 ✅, `next build` ✅, smoke test de login, proxy y webhook con firma inválida ✅.
- **Sin probar aún:** conexión real a Neon y llamadas reales a pey.
- Se creó este `MEMORY.md`.
