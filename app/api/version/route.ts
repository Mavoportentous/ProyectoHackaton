/**
 * Versión que está publicada ahora. La app abierta la compara con la suya (UpdateChecker)
 * para recargarse cuando hay un despliegue nuevo. Es pública: no expone nada sensible.
 */
export function GET(): Response {
  return Response.json(
    { version: process.env.NEXT_PUBLIC_APP_VERSION ?? "desconocida" },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
