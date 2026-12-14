import { beforeEach, describe, expect, it } from "vitest";
import { markAnnounced, resetAnnounced } from "@/lib/announced";

describe("markAnnounced", () => {
  beforeEach(() => resetAnnounced());

  it("anuncia un pago solo la primera vez", () => {
    expect(markAnnounced("tx-1")).toBe(true);
    expect(markAnnounced("tx-1")).toBe(false);
    expect(markAnnounced("tx-2")).toBe(true);
  });

  it("no crece sin límite", () => {
    for (let i = 0; i < 500; i++) markAnnounced(`tx-${i}`);
    // Los más recientes siguen marcados; los muy viejos se olvidan.
    expect(markAnnounced("tx-499")).toBe(false);
    expect(markAnnounced("tx-0")).toBe(true);
  });
});
