// Límite de intentos para el login con PIN.
// Vercel puede correr varias instancias a la vez, así que los conteos viven en Neon (tabla login_attempts),
// no en memoria. Hay dos reglas:
//   - por IP: 5 PIN incorrectos en 15 min bloquean esa IP hasta que termine la ventana;
//   - global: 100 PIN incorrectos en 1 hora (de cualquier IP) bloquean el login para todos.
// Con 6 dígitos (1,000,000 combinaciones) y 100 intentos por hora, adivinar el PIN tomaría años.

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export type AttemptRow = { failures: number; windowStart: Date };
export type Rule = { limit: number; windowMs: number };

export const RULES = {
  ip: { limit: 5, windowMs: 15 * 60 * 1000 },
  global: { limit: 100, windowMs: 60 * 60 * 1000 },
} as const satisfies Record<string, Rule>;

export const GLOBAL_KEY = "global";
export const ipKey = (ip: string) => `ip:${ip}`;

/** Dónde se guardan los conteos. En producción es Neon; en las pruebas, un Map. */
export interface AttemptStore {
  get(keys: string[]): Promise<Map<string, AttemptRow>>;
  /** Suma un fallo de forma atómica; si la ventana ya venció, reinicia el conteo en 1. */
  recordFailure(key: string, rule: Rule, now: Date): Promise<AttemptRow>;
  clear(key: string): Promise<void>;
}

/** Segundos que faltan para desbloquear (0 = no está bloqueado). */
export function blockedFor(row: AttemptRow | undefined, rule: Rule, now: Date): number {
  if (!row) return 0;
  const end = row.windowStart.getTime() + rule.windowMs;
  if (end <= now.getTime() || row.failures < rule.limit) return 0;
  return Math.ceil((end - now.getTime()) / 1000);
}

/** Antes de revisar el PIN: ¿esta IP (o todo el login) está bloqueada? */
export async function checkLogin(store: AttemptStore, ip: string, now = new Date()): Promise<{ retryAfter: number }> {
  const rows = await store.get([ipKey(ip), GLOBAL_KEY]);
  const retryAfter = Math.max(
    blockedFor(rows.get(ipKey(ip)), RULES.ip, now),
    blockedFor(rows.get(GLOBAL_KEY), RULES.global, now),
  );
  return { retryAfter };
}

/** PIN incorrecto: suma el fallo a la IP y al contador global. */
export async function registerFailure(
  store: AttemptStore,
  ip: string,
  now = new Date(),
): Promise<{ attemptsLeft: number; retryAfter: number }> {
  const [ipRow, globalRow] = await Promise.all([
    store.recordFailure(ipKey(ip), RULES.ip, now),
    store.recordFailure(GLOBAL_KEY, RULES.global, now),
  ]);
  return {
    attemptsLeft: Math.max(0, RULES.ip.limit - ipRow.failures),
    retryAfter: Math.max(blockedFor(ipRow, RULES.ip, now), blockedFor(globalRow, RULES.global, now)),
  };
}

/** PIN correcto: se borra el conteo de esa IP (el global se queda, para no premiar a un atacante con suerte). */
export async function registerSuccess(store: AttemptStore, ip: string): Promise<void> {
  await store.clear(ipKey(ip));
}

/** IP del cliente. En Vercel, x-real-ip y x-forwarded-for los pone la plataforma (no el cliente). */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || "unknown";
}

// ---------- Implementación con Neon ----------

let tableReady: Promise<void> | null = null;

/**
 * Crea la tabla si no existe, por si no se corrió `npm run db:push` antes del deploy.
 * La definición es la misma que `loginAttempts` en lib/db/schema.ts.
 */
function ensureTable(): Promise<void> {
  tableReady ??= db()
    .execute(
      sql`CREATE TABLE IF NOT EXISTS login_attempts (
        key text PRIMARY KEY,
        failures integer NOT NULL DEFAULT 0,
        window_start timestamp with time zone NOT NULL DEFAULT now()
      )`,
    )
    .then(() => undefined)
    .catch((err) => {
      tableReady = null; // reintentar en la siguiente petición
      throw err;
    });
  return tableReady;
}

const toRow = (r: Record<string, unknown>): AttemptRow => ({
  failures: Number(r.failures),
  windowStart: new Date(r.window_start as string | Date),
});

export const neonAttemptStore: AttemptStore = {
  async get(keys) {
    await ensureTable();
    const res = await db().execute(
      sql`SELECT key, failures, window_start FROM login_attempts WHERE key IN (${sql.join(
        keys.map((k) => sql`${k}`),
        sql`, `,
      )})`,
    );
    return new Map(res.rows.map((r) => [String(r.key), toRow(r)]));
  },

  async recordFailure(key, rule, now) {
    await ensureTable();
    const cutoff = new Date(now.getTime() - rule.windowMs).toISOString();
    const nowIso = now.toISOString();
    const res = await db().execute(sql`
      INSERT INTO login_attempts (key, failures, window_start)
      VALUES (${key}, 1, ${nowIso})
      ON CONFLICT (key) DO UPDATE SET
        failures = CASE WHEN login_attempts.window_start <= ${cutoff} THEN 1 ELSE login_attempts.failures + 1 END,
        window_start = CASE WHEN login_attempts.window_start <= ${cutoff} THEN ${nowIso}::timestamptz ELSE login_attempts.window_start END
      RETURNING failures, window_start`);
    return toRow(res.rows[0]);
  },

  async clear(key) {
    await ensureTable();
    await db().execute(sql`DELETE FROM login_attempts WHERE key = ${key}`);
  },
};
