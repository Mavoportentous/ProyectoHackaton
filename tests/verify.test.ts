import { describe, expect, it } from "vitest";
import { findPaymentsByAmount, parseAmountToCents } from "@/lib/verify";

describe("parseAmountToCents", () => {
  it.each([
    ["85", 8500],
    ["85.50", 8550],
    ["85,5", 8550],
    ["$ 1,250.00", 125000],
    ["0.01", 1],
  ])("%s → %i", (input, cents) => expect(parseAmountToCents(input)).toBe(cents));

  it.each(["", "abc", "0", "1.234", "-5", "1..2"])("rechaza %j", (input) => expect(parseAmountToCents(input)).toBeNull());
});

describe("findPaymentsByAmount", () => {
  const items = [
    { transactionId: "a", amountCents: 8550, trackingKey: "111", paidAt: "2026-12-14T17:00:00.000Z" },
    { transactionId: "b", amountCents: 4000, trackingKey: "222", paidAt: "2026-12-14T18:00:00.000Z" },
    { transactionId: "c", amountCents: 8550, trackingKey: "333", paidAt: "2026-12-14T19:00:00.000Z" },
  ];
  it("encuentra solo el monto exacto, el más reciente primero", () => {
    expect(findPaymentsByAmount(items, 8550).map((p) => p.transactionId)).toEqual(["c", "a"]);
  });
  it("devuelve vacío si no llegó", () => {
    expect(findPaymentsByAmount(items, 8500)).toEqual([]);
  });
});
