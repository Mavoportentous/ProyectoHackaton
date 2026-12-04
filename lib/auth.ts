// Sesión mínima: PIN del comercio + cookie firmada con HMAC (Web Crypto).
// Funciona igual en el proxy y en los route handlers.

export const SESSION_COOKIE = "pagado_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

const enc = new TextEncoder();

async function hmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Buffer.from(sig).toString("base64url");
}

function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  return s;
}

/** Comparación en tiempo constante para strings cortos. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(nowMs = Date.now()): Promise<string> {
  const exp = Math.floor(nowMs / 1000) + SESSION_MAX_AGE;
  return `${exp}.${await hmac(String(exp), getSecret())}`;
}

export async function verifySessionToken(token: string | undefined, nowMs = Date.now()): Promise<boolean> {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < nowMs / 1000) return false;
  try {
    return safeEqual(sig, await hmac(exp, getSecret()));
  } catch {
    return false;
  }
}

export function checkPin(pin: string): boolean {
  const expected = process.env.APP_PIN;
  if (!expected) return false;
  return safeEqual(pin, expected);
}

/** Para route handlers que el proxy deja pasar (p. ej. /api/reconcile con cron). */
export async function isAuthenticated(req: Request): Promise<boolean> {
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return verifySessionToken(match?.[1]);
}
