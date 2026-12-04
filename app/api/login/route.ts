import { cookies } from "next/headers";
import { checkPin, createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";

export async function POST(req: Request): Promise<Response> {
  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
  if (!pin || !checkPin(String(pin))) {
    await new Promise((r) => setTimeout(r, 600)); // frena intentos por fuerza bruta
    return Response.json({ error: "PIN incorrecto" }, { status: 401 });
  }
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
