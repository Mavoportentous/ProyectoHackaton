# MEMORY — Pagado (Hackatón México 2026)

Bitácora del proyecto: estado, decisiones y cambios. **Léela antes de empezar a trabajar y actualízala al terminar cada sesión.**
Las entradas nuevas van arriba en la bitácora. Horas en CDMX (UTC−6).

---

## Estado actual (actualizado: mar 8 dic 2026, 13:10)

| Área | Estado |
|---|---|
| Cuenta pey / API key | ✅ Cuenta creada en portal.mipey.mx y API key creada (Desarrollador › API keys), ligada a la cuenta CoDi propia |
| CLABE de prueba de pey | ✅ **Registrada el mar 8 dic** con `POST /bank-account`. Su `id` está en `PEY_BANK_ACCOUNT_ID` (`.env.local` y Vercel). Todos los cobros (QR, push y QR fijo) caen ahí hasta que se active la CLABE propia |
| Registro de CLABE + validación de producción | 🟡 **Solicitud enviada el jue 3 dic.** Estado en el portal: *Pendiente*. Pey da máximo 5 días hábiles → activa **a más tardar el jue 10 dic**. Revisar el portal cada día; si el mar 8 sigue pendiente, escribir a pey / legal@pey.mx mencionando el hackatón |
| Registro en pey.build | ✅ Hecho. Insignias Welcome, Crew e Ignition |
| Postulación en el Portal del hackatón | ✅ **Proyecto creado el lun 7 dic** en pey.build, equipo **Maveitor** (individual: solo Miguel, que es el Representante). Título: "Pagado — caja de voz para tienditas (usa CoDi)". Camino al envío: 3 de 4 |
| Envío del proyecto (paso 4 de 4 en pey.build) | ⏳ Vie 11 / sáb 12: "Ir a mis proyectos" y compartir los enlaces (demo, video, repo) |
| Código base (scaffold + MVP) | ✅ Escrito; build, lint y 19 pruebas pasan |
| Base de datos Neon | ✅ Proyecto `pagado` (`green-queen-72510692`, aws-us-east-1, Postgres 18). Tablas creadas con `db:push` |
| Deploy en Vercel | ✅ **https://proyecto-hackaton-six.vercel.app** (importado desde GitHub `Mavoportentous/ProyectoHackaton`, rama `main`; cada push redeploya). Falta: `PEY_WEBHOOK_SECRET` (y `PEY_API_KEY` si no se puso) y confirmar la conexión a Neon entrando con el PIN |
| Webhook registrado en el portal de pey | ⏳ Pendiente (requiere deploy + API key) |
| Pruebas reales con $0.01 | ⏳ Ya se pueden hacer con la CLABE de prueba (solo $0.01: no se devuelve). Falta el primer cobro real de punta a punta |
| Video, descripción, instrucciones de prueba | ⏳ Vie 11 |
| Entrega final | ⏳ Sáb 12 **antes del mediodía** (cierra 23:59) |

### Siguiente paso
1. **Commit y push** de los cambios del mar 8 (`lib/pey/client.ts`, `.env.example`, `MEMORY.md`): a las 13:10 el último commit en git seguía siendo el del lun 7 ("Neon configurado y bitácora actualizada"). Antes, correr `npm test` y `npm run typecheck`.
2. Entrar a la app en producción con el PIN y abrir **Corte** para confirmar que lee Neon (si no se hizo ya).
3. Registrar el webhook en portal.mipey.mx con `https://proyecto-hackaton-six.vercel.app/api/webhooks/pey`, pegar el `whsec_…` en Vercel como `PEY_WEBHOOK_SECRET` y redeployar. Después, el webhook con firma falsa debe responder 401.
4. **Primer cobro real de $0.01 con la CLABE de prueba:** QR desde la app → pagar desde la app del banco → ver `codi.qr.payment_received` en Webhook Logs → la app debe anunciar el pago con voz. Repetir con un push.
5. Script local que mande webhooks firmados al servidor para probar el flujo sin pey.
6. Revisar a diario el estado de la CLABE propia en el portal (si sigue *Pendiente* el mié 9, escribir a pey / legal@pey.mx mencionando el hackatón). Cuando esté activa: dejar `PEY_BANK_ACCOUNT_ID` vacía en `.env.local` y Vercel, regenerar el QR fijo (y reimprimir el cartel) y hacer el cobro real de $0.01 con la cuenta propia.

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
`PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `PEY_BANK_ACCOUNT_ID` (opcional), `PEY_BASE_URL`, `PEY_QR_EXPIRATION`, `MERCHANT_CONCEPT`, `DATABASE_URL`, `APP_PIN`, `SESSION_SECRET` (≥32 caracteres), `CRON_SECRET`.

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

### 2026-12-08 (mar, 13:10) — CLABE de prueba configurada
- Miguel registró la CLABE de prueba de pey con `POST /bank-account` (desde Git Bash en la carpeta del proyecto) y puso su `id` en `PEY_BANK_ACCOUNT_ID`, tanto en `.env.local` como en las variables de entorno de Vercel.
- Con esto ya se puede probar en producción sin esperar a la CLABE propia. Recordatorio: lo que se paga a esa cuenta no se devuelve, así que solo $0.01.
- Pendiente: commit y push de los cambios del día y el primer cobro real de punta a punta (ver "Siguiente paso").

### 2026-12-08 (mar, 13:00) — Cuenta CoDi configurable (CLABE de prueba)
- `lib/pey/client.ts`: nueva opción `defaultBankAccountId`, que se lee de `PEY_BANK_ACCOUNT_ID` en `getPeyClient()`. `createQr` y `createPushNotification` la agregan como `bankAccountId` cuando la llamada no trae una. Así se cubren en un solo lugar el cobro QR, el push (`app/api/charges`) y el QR fijo (`app/api/fixed-qr`), sin tocar las rutas.
- Si `PEY_BANK_ACCOUNT_ID` está vacía, no se manda `bankAccountId` y el cobro cae en la cuenta ligada a la API key (la CLABE propia, cuando esté activa).
- `.env.example`: se documentó `PEY_BANK_ACCOUNT_ID`.
- Verificado aislado: `tsc --strict` ✅ y prueba con fetch falso (usa el default, respeta un `bankAccountId` explícito, ignora un valor vacío) ✅. Falta correr `npm test` y `npm run typecheck` en la máquina.
- **Ojo con el QR fijo:** queda ligado a la cuenta con la que se creó. Al cambiar a la CLABE propia hay que generar un QR fijo nuevo (y reimprimir el cartel).

### 2026-12-07 (lun, 22:45) — Primer deploy en Vercel
- Deploy en https://proyecto-hackaton-six.vercel.app, importado desde GitHub (`Mavoportentous/ProyectoHackaton`).
- Smoke test en producción: `/` redirige al login ✅; `/login` carga ✅; login con PIN malo → 401 ✅; `/api/corte` y `POST /api/charges` sin sesión → 401 ✅.
- `POST /api/webhooks/pey` con firma falsa → **500**, esperado porque aún no hay `PEY_WEBHOOK_SECRET` (el verificador lo trata como error de configuración). Con el secreto puesto debe dar 401.
- Sin confirmar: conexión a Neon desde producción (requiere entrar con el PIN).

### 2026-12-07 (lun, 21:42) — Postulación hecha
- Se creó el proyecto en pey.build con el equipo Maveitor (título "Pagado — caja de voz para tienditas (usa CoDi)" y descripción corta de ~150 palabras). El portal marca 3 de 4 pasos: falta "Envía un proyecto", que es la entrega final.
- Equipo individual: Miguel es el único integrante y el Representante. En la entrega, la lista de integrantes es solo él.
- El portal muestra el hackatón del 14 nov al 15 dic 2026 y 1952 participantes.

### 2026-12-07 (lun) — Estado de la CLABE
- Se registra que la solicitud de CLABE / validación de producción **se envió el jue 3 dic** en portal.mipey.mx (Miguel lo confirmó con una captura del portal ese día). Estado: *Pendiente*; activación esperada a más tardar el jue 10 dic.
- No guardar la CLABE ni el RFC reales en el repo, y taparlos en el video y en capturas del pitch.

### 2026-12-04 (vie) — Neon listo
- Se instaló el Neon CLI (`npm i -g neon`, v9.13.0), se inició sesión con `neon login` y se instaló el plugin `neon-postgres` para Claude Code (skills + MCP).
- Se creó el proyecto Neon `pagado` (`green-queen-72510692`, aws-us-east-1, Postgres 18). La cadena pooled está en `DATABASE_URL` de `.env.local`.
- Carpeta enlazada al proyecto con `neon link --no-env-pull` (archivo `.neon`, ignorado por git). Skills y MCP de Neon vienen del plugin `neon-postgres@neon` (nivel usuario, se actualiza solo); no instalar `neon mcp`/`neon skills` aparte.
- `npm run db:push` creó `charges`, `payments` y `webhook_events`. Verificado: `/api/payments` y `/api/corte` responden 200 con sesión.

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
