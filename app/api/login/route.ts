import { cookies } from "next/headers";
import { checkPin, createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { checkLogin, clientIp, neonAttemptStore, registerFailure, registerSuccess } from "@/lib/rate-limit";

const minutes = (secs: number) => Math.max(1, Math.ceil(secs / 60));

function tooMany(retryAfter: number): Response {
  return Response.json(
    { error: `Demasiados intentos. Espera ${minutes(retryAfter)} min.`, retryAfter },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export async function POST(req: Request): Promise<Response> {
  const ip = clientIp(req);

  // Si la BD falla, se deja pasar al siguiente paso (sigue el retraso de 600 ms):
  // mejor que dejar al comercio sin poder entrar.
  try {
    const { retryAfter } = await checkLogin(neonAttemptStore, ip);
    if (retryAfter > 0) return tooMany(retryAfter);
  } catch (err) {
    console.error("rate-limit: no se pudo leer login_attempts", err);
  }

  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
  if (!pin || !checkPin(String(pin))) {
    await new Promise((r) => setTimeout(r, 600)); // frena intentos por fuerza bruta
    try {
      const { attemptsLeft, retryAfter } = await registerFailure(neonAttemptStore, ip);
      if (retryAfter > 0) return tooMany(retryAfter);
      return Response.json({ error: "PIN incorrecto", attemptsLeft }, { status: 401 });
    } catch (err) {
      console.error("rate-limit: no se pudo registrar el intento", err);
      return Response.json({ error: "PIN incorrecto" }, { status: 401 });
    }
  }

  await registerSuccess(neonAttemptStore, ip).catch((err) => console.error("rate-limit: no se pudo limpiar", err));
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return Response.json({ ok: true });
}

export async function DELETE(): Promise<Response> {
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
