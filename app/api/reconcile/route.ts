import { isAuthenticated } from "@/lib/auth";
import { reconcileAll } from "@/lib/pey/process";

// El proxy deja pasar esta ruta: se autoriza aquí con la sesión o con CRON_SECRET.
async function authorized(req: Request): Promise<boolean> {
  const cron = process.env.CRON_SECRET;
  if (cron && req.headers.get("authorization") === `Bearer ${cron}`) return true;
  return isAuthenticated(req);
}

async function handle(req: Request): Promise<Response> {
  if (!(await authorized(req))) return new Response(null, { status: 401 });
  const result = await reconcileAll();
  return Response.json(result);
}

/** Al abrir el corte del día. */
export const POST = handle;
/** Vercel Cron (diario en Hobby). */
export const GET = handle;
