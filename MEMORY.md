# MEMORY — Pagado (Hackatón México 2026)

Bitácora del proyecto: estado, decisiones y cambios. **Léela antes de empezar a trabajar y actualízala al terminar cada sesión.**
Las entradas nuevas van arriba en la bitácora. Horas en CDMX (UTC−6).

---

## Estado actual (actualizado: mié 9 dic 2026, 00:10)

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
| Webhook registrado en el portal de pey | ✅ Registrado el mar 8 dic con `https://proyecto-hackaton-six.vercel.app/api/webhooks/pey`. `PEY_WEBHOOK_SECRET` puesto en Vercel y redeployado. Falta comprobar que una firma falsa responda 401 |
| Cobro QR en producción | ✅ **Primer cobro real completo el mar 8 dic, 14:10.** QR de $0.01 (a la CLABE de prueba) pagado desde BBVA → webhook → la app mostró "Recibiste $0.01" con la clave de rastreo y lo anunció con voz. **El requisito obligatorio del hackatón (cobrar con CoDi y reaccionar al resultado) ya funciona en producción** |
| Pruebas reales con $0.01 | ✅ QR y **cobro push al celular** probados de punta a punta. Faltan: QR fijo y modo bocina con un pago real entrando |
| Video, descripción, instrucciones de prueba | ⏳ Vie 11 |
| Entrega final | ⏳ Sáb 12 **antes del mediodía** (cierra 23:59) |

### Siguiente paso
1. ~~Commit y push de lo del mar 8 por la tarde~~ ✅ (mar 8, ~15:30; Miguel confirma que todo funciona en producción).
2. ~~Nuevo diseño: npm install, commit y push~~ ✅ (mar 8 por la noche). **Pendiente:** commit y push del arreglo del QR en móvil y del nuevo interruptor (mié 9, 00:10); luego revisar en el celular el cartel, la pantalla de QR y un cobro real de $0.01.
3. **Mié 9 — pulido restante:** íconos PNG 192/512 para la PWA, `public/sounds/caja.mp3`; probar en celulares reales (voz, vibración, Wake Lock). Opcional: verificación anti-capturas.
4. **Preparar la demo para el jurado:** decidir el PIN de prueba que irá en la entrega (la app cobra de verdad: los jueces pagarían a la cuenta de Miguel).
5. **Textos de la entrega:** descripción (≤500 palabras, con cómo usa el API de pey), instrucciones de prueba (≤1,000 palabras), declaración de componentes previos y de terceros, lista de integrantes (solo Miguel). Decidir si el repo de GitHub se comparte público (revisar que no tenga secretos).
6. **Vie 11 — video** de ≤3 min con un cobro CoDi completo (QR → pago en el banco → voz y pantalla de pagado con palomita verde), tapando CLABE, RFC y datos personales.
7. **Sáb 12 — enviar** en pey.build (paso 4 de 4) **antes del mediodía**, y comprobar que demo, video y repo abren sin sesión.
8. Revisar a diario el estado de la CLABE propia en el portal (si sigue *Pendiente* el mié 9, escribir a pey / legal@pey.mx mencionando el hackatón). Cuando esté activa: dejar `PEY_BANK_ACCOUNT_ID` vacía en `.env.local` y Vercel, regenerar el QR fijo (y reimprimir el cartel) y hacer el cobro real de $0.01 con la cuenta propia.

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
- **Fuentes locales:** IBM Plex Sans y IBM Plex Mono con los paquetes `@fontsource/ibm-plex-sans` y `@fontsource/ibm-plex-mono` (no `next/font/google`), así el build no depende de la red. Se quitó `geist`.
- **Diseño (desde el mar 8):** editorial suizo en blanco y negro, elegido entre propuestas generadas con Gemini. Tiene modo claro y oscuro: el tema vive en `<html data-theme>` y un script en `app/layout.tsx` lo aplica antes de pintar (lo guardado en `localStorage` `pagado-theme`, o el del sistema), para que no haya parpadeo. El interruptor sol/luna está en `components/ThemeToggle.tsx`. Colores semánticos en `app/globals.css`: `paper`, `ink`, `muted`, `line`, `ok`, `bad`, `live`. Reglas: **pagado = pantalla invertida (`.inverse`) con palomita verde**; **vencido o error = X roja** (`components/StatusIcon.tsx`, con `StatusIcon` y `ErrorNote`); el verde solo se usa además en el indicador de bocina activa. El QR y el cartel van siempre negro sobre blanco. Horas en formato de 24 h.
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
| `lib/money.ts` · `lib/speech.ts` · `lib/auth.ts` · `lib/theme.ts` | Montos, voz, sesión y clave del tema |
| `components/` | `AppHeader` (encabezado con tema), `ThemeToggle`, `StatusIcon`/`ErrorNote`, `Keypad`, `NavBar`, `PaidOverlay`, `QrDisplay`, `Countdown`, `icons` |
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
- [x] Pulido visual, estados de error (sin red, QR expirado) y letra grande: hecho con el nuevo diseño (mar 8).
- [ ] Probar en iPhone y Android reales: voz, vibración, Wake Lock.
- [ ] Roadmap para el pitch: multi-comercio, Web Push en segundo plano, facturación.

---

## Bitácora de cambios

### 2026-12-09 (mié, 00:10) — QR deformado en móvil e interruptor de tema
- Miguel ya había hecho commit y push del nuevo diseño ("feat: enhance UI and functionality across various components"). Al probarlo en su celular, **el QR del cartel salía deformado** (más alto que ancho).
- **Causa:** `QRCode.toCanvas` fija el ancho y el alto del `<canvas>` en píxeles; con `max-width: 100%` el ancho se encogía en pantallas angostas pero el alto no.
- **Arreglo:** `components/QrDisplay.tsx` ahora genera una imagen (`toDataURL`, a doble resolución) dentro de un contenedor cuadrado `w-full` con `maxWidth = size`, y la imagen va con `h-auto`. El cartel y la pantalla de QR (`app/cartel/page.tsx`, `app/cobro/[id]/CobroView.tsx`) dan ancho completo al contenedor. Medido con Playwright a 360 y 412 px: el QR queda cuadrado (264×264, 300×300 y 260×260).
- **Interruptor de tema** (`components/ThemeToggle.tsx`): ahora tiene colores fijos en los dos temas, como pidió Miguel. **El sol va en contorno negro sobre fondo blanco y la luna en blanco (rellena) sobre fondo negro**, con una línea divisoria. El activo se ve completo y el inactivo atenuado.
- Verificado: typecheck, lint, 19/19 pruebas y build ✅. Falta commit y push.

### 2026-12-08 (mar, 18:45) — Nuevo diseño editorial B/N con modo claro y oscuro
- **Proceso:** Miguel pidió primero ejercicios visuales. Claude manejó Gemini Desktop en su computadora y generó 3 propuestas (tiendita mexicana, editorial B/N y fintech oscura), luego 2 variantes de la editorial (ticket de caja y suizo invertido). **Miguel eligió el suizo invertido** y pidió modo claro y oscuro con interruptor. También pidió: **palomita verde para pagado y X roja para vencido o error.**
- Se rediseñaron todas las pantallas (cobrar, QR, push, pagado, vencido, bocina, corte, cartel y login): encabezado "PAGADO" + subtítulo entre líneas, etiquetas en mono mayúsculas, montos gigantes, teclado en retícula, botón principal en bloque y nav inferior en mono.
- Archivos nuevos: `components/AppHeader.tsx`, `components/ThemeToggle.tsx`, `components/StatusIcon.tsx`, `components/icons.tsx` y `lib/theme.ts`. Se reescribieron `app/globals.css`, `app/layout.tsx`, todas las páginas, `Keypad`, `NavBar`, `PaidOverlay` y `QrDisplay`. `app/manifest.ts` ahora usa theme_color negro.
- `package.json` y `package-lock.json`: se agregaron `@fontsource/ibm-plex-sans` y `@fontsource/ibm-plex-mono` y se quitó `geist`. **Hay que correr `npm install` antes de `npm run dev`.**
- Verificado en la nube: `typecheck` ✅, `lint` ✅, `npm test` 19/19 ✅, `next build` ✅. Se tomaron capturas con Playwright de todas las pantallas en los dos temas, con las APIs simuladas. Se comprobó que el interruptor cambia el tema y lo guarda, y que un error al cobrar muestra la X roja.
- Falta probar en celulares reales y en producción (con datos reales de pey).

### 2026-12-08 (mar, 14:35) — Mejoras al modo bocina y a la voz
- `app/bocina/page.tsx`: al activar muestra **"Vendido hoy"** (total y número de pagos del día, leídos de `/api/corte`) y la lista de pagos de hoy; si no hay, un mensaje de estado vacío. Indicador "Escuchando pagos…" con un punto verde animado. Arranque en orden (último pago → resumen del día → escuchar) y deduplicación por `transactionId`, para que un pago no se sume dos veces.
- `app/api/payments/route.ts`: ahora también devuelve `transactionId`.
- `lib/speech.ts`: los anuncios **se forman en fila** (ya no se llama a `speechSynthesis.cancel()`, que cortaba el anuncio anterior) y se llama a `resume()` antes de hablar. **Prefiere una voz femenina**: por nombre (Dalia, Sabina, Paulina, Mónica, voces "Google español"…), primero es-MX, luego es-US y luego cualquier español. La API del navegador no expone el género, así que si no hay ninguna conocida usa la primera es-MX.
- `tests/money.test.ts`: se arregló una prueba que fallaba al azar (cambiaba el último carácter del token por "A" y, si ya era "A", el token no cambiaba).
- Verificado en la nube con todo el proyecto: `npm run typecheck` ✅, `npm run lint` ✅, `npm test` 19/19 ✅ (5 corridas seguidas) y `next build` ✅. Esto incluye los arreglos de errores de las 14:15 (`app/api/charges/route.ts` y `app/page.tsx`).
- Falta probarlo en el navegador real: anuncio de dos pagos seguidos y qué voz elige en Windows y en el celular.

### 2026-12-08 (mar, 14:25) — Push probado; aclaración del modo bocina
- **Cobro push al celular: funciona** en producción.
- **Modo bocina:** al activarlo consulta `/api/payments?after=<último id>` cada 3 s y responde `{"lastId":2,"items":[]}` mientras no entren pagos nuevos. Es el comportamiento esperado: empieza a escuchar "desde ahora" y solo habla cuando llega un pago posterior. Para verlo funcionar hay que pagar algo con la bocina abierta (otro dispositivo o el QR fijo).
- Mejoras detectadas (hechas a las 14:35): mostrar un estado vacío ("Aún no hay pagos nuevos") y el total del día para que la pantalla no se vea muerta en el video; `announce()` llama a `speechSynthesis.cancel()`, así que si entran dos pagos en la misma consulta solo se escucharía el último.

### 2026-12-08 (mar, 14:20) — ✅ Primer cobro CoDi completo en producción
- Miguel pagó el QR de $0.01 desde su app de BBVA (ya tenía CoDi; no hizo falta generar otro QR). Comprobante BBVA "Pago QR CoDi®", 14:10 h, concepto "Compra en tienda", referencia 399338, clave de rastreo **5727842204**, destino la CLABE de prueba de pey (·5713).
- La app pasó a la pantalla verde "Recibiste $0.01" con la misma clave de rastreo y **anunció el monto con voz** (voz masculina por defecto del navegador).
- Con esto queda probado el flujo completo: QR → pago → webhook firmado → confirmación con `GET /transaction` → registro en Neon → polling → voz.
- Guardar el comprobante de BBVA y la captura de la app como evidencia para el video y el pitch (tapando datos personales).

### 2026-12-08 (mar, 14:15) — Primer QR en producción
- **Error:** al cobrar con QR, `POST /api/charges` respondía 500 con el cuerpo vacío y la app mostraba "Unexpected end of JSON input". **Causa:** `PEY_API_KEY` estaba vacía en Vercel; `getPeyClient()` truena y estaba fuera del try. Miguel editó la variable, redeployó y **se generó el primer QR real de $0.01** (a la CLABE de prueba).
- Webhook registrado en el portal de pey (URL de producción) y `PEY_WEBHOOK_SECRET` puesto en Vercel. Ojo: el webhook va ligado a la API key; si se crea una key nueva hay que volver a registrar el webhook y cambiar el secreto.
- `PEY_BANK_ACCOUNT_ID` está solo en Production en Vercel; agregarla también a Preview si se van a usar URLs de preview.
- Probar siempre en https://proyecto-hackaton-six.vercel.app: las URLs `proyecto-hackaton-<hash>-…vercel.app` son de un deploy específico y se quedan con las variables de ese momento.
- **Arreglos (commit pendiente a las 14:15; verificados a las 14:35):** `app/api/charges/route.ts` (un error de configuración responde JSON claro, "Falta configurar pey en el servidor"; los errores inesperados incluyen `detail`) y `app/page.tsx` (tolera un 500 sin cuerpo y muestra el código de error). No se probaron con `npm test` ni build.
- Siguiente bloqueo: la app bancaria de Miguel todavía no le permite pagar con CoDi.

### 2026-12-08 (mar, 13:10) — CLABE de prueba configurada
- Miguel registró la CLABE de prueba de pey con `POST /bank-account` (desde Git Bash en la carpeta del proyecto) y puso su `id` en `PEY_BANK_ACCOUNT_ID`, tanto en `.env.local` como en las variables de entorno de Vercel.
- Con esto ya se puede probar en producción sin esperar a la CLABE propia. Recordatorio: lo que se paga a esa cuenta no se devuelve, así que solo $0.01.
- Commit y push hechos a las 13:10 ("feat: add support for default bank account ID in PeyClient and update environment variables"); Vercel redeploya solo desde `main`.
- Pendiente: el primer cobro real de punta a punta (ver "Siguiente paso").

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
