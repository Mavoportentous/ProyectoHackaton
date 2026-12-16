import { describe, expect, it } from "vitest";
import { keypadPress, pesosToCents, phonePress, spokenAmount } from "@/lib/money";
import { createSessionToken, verifySessionToken } from "@/lib/auth";

describe("money", () => {
  it("dice el monto como persona", () => {
    expect(spokenAmount(8550)).toBe("85 pesos con 50 centavos");
    expect(spokenAmount(8500)).toBe("85 pesos");
    expect(spokenAmount(100)).toBe("1 peso");
    expect(spokenAmount(101)).toBe("1 peso con 1 centavo");
    expect(spokenAmount(1)).toBe("1 centavo");
    expect(spokenAmount(150000)).toBe("1,500 pesos");
  });

  it("teclado tipo terminal", () => {
    let c = 0;
    for (const k of ["8", "5", "5", "0"]) c = keypadPress(c, k);
    expect(c).toBe(8550);
    expect(keypadPress(c, "back")).toBe(855);
    expect(keypadPress(85, "00")).toBe(8500);
  });

  it("convierte pesos de pey a centavos sin errores de flotante", () => {
    expect(pesosToCents(0.01)).toBe(1);
    expect(pesosToCents(85.5)).toBe(8550);
    expect(pesosToCents(19.99)).toBe(1999);
  });
});

describe("sesión", () => {
  it("firma y verifica la cookie", async () => {
    process.env.SESSION_SECRET = "x".repeat(40);
    const t = await createSessionToken();
    expect(await verifySessionToken(t)).toBe(true);
    // Cambiar el último carácter por uno distinto (si ya era "A", usar "B"; si no, la prueba fallaba al azar).
    expect(await verifySessionToken(t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"))).toBe(false);
    expect(await verifySessionToken("123.abc")).toBe(false);
  });
});

describe("phonePress", () => {
  it("escribe hasta 10 dígitos y borra", () => {
    let p = "";
    for (const k of "551234567890") p = phonePress(p, k);
    expect(p).toBe("5512345678");
    expect(phonePress(p, "back")).toBe("551234567");
    expect(phonePress("55123456", "00")).toBe("5512345600");
    expect(phonePress("551234567", "00")).toBe("5512345670");
    expect(phonePress("", "back")).toBe("");
  });
});
