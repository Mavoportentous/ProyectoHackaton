import { describe, expect, it } from "vitest";
import {
  type AttemptRow,
  type AttemptStore,
  checkLogin,
  clientIp,
  registerFailure,
  registerSuccess,
  RULES,
} from "@/lib/rate-limit";

/** Misma lógica que el upsert de Neon, en memoria. */
function memoryStore(): AttemptStore & { rows: Map<string, AttemptRow> } {
  const rows = new Map<string, AttemptRow>();
  return {
    rows,
    async get(keys) {
      return new Map(keys.flatMap((k) => (rows.has(k) ? [[k, rows.get(k)!] as const] : [])));
    },
    async recordFailure(key, rule, now) {
      const cur = rows.get(key);
      const expired = !cur || cur.windowStart.getTime() <= now.getTime() - rule.windowMs;
      const next = expired ? { failures: 1, windowStart: now } : { ...cur, failures: cur.failures + 1 };
      rows.set(key, next);
      return next;
    },
    async clear(key) {
      rows.delete(key);
    },
  };
}

const t0 = new Date("2026-12-10T20:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);
const MIN = 60 * 1000;

describe("límite de intentos del login", () => {
  it("bloquea una IP al quinto PIN incorrecto y avisa cuántos quedan", async () => {
    const store = memoryStore();
    for (let i = 1; i <= 4; i++) {
      const r = await registerFailure(store, "1.1.1.1", at(i * 1000));
      expect(r.retryAfter).toBe(0);
      expect(r.attemptsLeft).toBe(5 - i);
    }
    const fifth = await registerFailure(store, "1.1.1.1", at(5000));
    expect(fifth.retryAfter).toBeGreaterThan(0);
    expect((await checkLogin(store, "1.1.1.1", at(6000))).retryAfter).toBeGreaterThan(14 * 60);
  });

  it("no afecta a otras IPs", async () => {
    const store = memoryStore();
    for (let i = 0; i < 5; i++) await registerFailure(store, "1.1.1.1", t0);
    expect((await checkLogin(store, "2.2.2.2", t0)).retryAfter).toBe(0);
  });

  it("se desbloquea cuando termina la ventana de 15 min", async () => {
    const store = memoryStore();
    for (let i = 0; i < 5; i++) await registerFailure(store, "1.1.1.1", t0);
    expect((await checkLogin(store, "1.1.1.1", at(14 * MIN))).retryAfter).toBeGreaterThan(0);
    expect((await checkLogin(store, "1.1.1.1", at(15 * MIN))).retryAfter).toBe(0);
    // Tras la ventana el conteo vuelve a empezar.
    expect((await registerFailure(store, "1.1.1.1", at(16 * MIN))).attemptsLeft).toBe(4);
  });

  it("un PIN correcto borra el conteo de la IP", async () => {
    const store = memoryStore();
    for (let i = 0; i < 3; i++) await registerFailure(store, "1.1.1.1", t0);
    await registerSuccess(store, "1.1.1.1");
    expect((await registerFailure(store, "1.1.1.1", t0)).attemptsLeft).toBe(4);
  });

  it("el límite global frena ataques desde muchas IPs", async () => {
    const store = memoryStore();
    for (let i = 0; i < RULES.global.limit; i++) await registerFailure(store, `10.0.${Math.floor(i / 4)}.${i % 4}`, t0);
    expect((await checkLogin(store, "9.9.9.9", at(MIN))).retryAfter).toBeGreaterThan(0);
    expect((await checkLogin(store, "9.9.9.9", at(61 * MIN))).retryAfter).toBe(0);
  });

  it("lee la IP de los encabezados de Vercel", () => {
    const req = (h: Record<string, string>) => new Request("https://x.test/api/login", { headers: h });
    expect(clientIp(req({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "5.6.7.8" }))).toBe("1.2.3.4");
    expect(clientIp(req({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
    expect(clientIp(req({}))).toBe("unknown");
  });
});
