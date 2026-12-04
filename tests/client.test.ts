import { describe, expect, it } from "vitest";
import { PeyClient, PeyError } from "@/lib/pey/client";

type Call = { url: string; init: RequestInit };

function fakeFetch(responses: Array<{ status: number; body: unknown }>, calls: Call[] = []): typeof fetch {
  return (async (url: URL | string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    const r = responses.shift();
    if (!r) throw new Error("sin respuesta preparada");
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status });
  }) as typeof fetch;
}

describe("PeyClient", () => {
  it("createQr aplica expiración por defecto y redondea a 2 decimales", async () => {
    const calls: Call[] = [];
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch([{ status: 201, body: { id: "idc", qrString: "s", qrImage: null } }], calls),
    });
    await client.createQr({ amount: 85.499999 });
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.expiration).toBe(900);
    expect(sent.amount).toBe(85.5);
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer k");
  });

  it("rechaza expiraciones entre 1 y 359", () => {
    const client = new PeyClient({ apiKey: "k", fetch: fakeFetch([]) });
    expect(() => client.createQr({ amount: 10, expiration: 120 })).toThrow(RangeError);
  });

  it("permite expiration 0 explícito (QR fijo)", async () => {
    const calls: Call[] = [];
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch([{ status: 201, body: { id: "idc", qrString: "s", qrImage: null } }], calls),
    });
    await client.createQr({ amount: 0, expiration: 0 });
    expect(JSON.parse(String(calls[0].init.body)).expiration).toBe(0);
  });

  it("mapea el sobre de error a PeyError", async () => {
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch([{ status: 400, body: { error: { message: "no", type: "INVALID_STATE", requestId: "req-1" } } }]),
    });
    await expect(client.createQr({ amount: 10, expiration: 600 })).rejects.toMatchObject({
      name: "PeyError",
      type: "INVALID_STATE",
      requestId: "req-1",
      status: 400,
    });
  });

  it("NO reintenta un POST que falla con 503", async () => {
    const calls: Call[] = [];
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch(
        [
          { status: 503, body: { error: { type: "SERVICE_UNAVAILABLE" } } },
          { status: 201, body: { id: "x", qrString: "s", qrImage: null } },
        ],
        calls,
      ),
    });
    await expect(client.createQr({ amount: 10, expiration: 600 })).rejects.toBeInstanceOf(PeyError);
    expect(calls).toHaveLength(1);
  });

  it("SÍ reintenta un GET que falla con 503", async () => {
    const calls: Call[] = [];
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch(
        [
          { status: 503, body: { error: { type: "SERVICE_UNAVAILABLE" } } },
          { status: 200, body: { id: "tx", status: "PAID", amount: 10 } },
        ],
        calls,
      ),
    });
    const tx = await client.getTransaction("tx");
    expect(tx.status).toBe("PAID");
    expect(calls).toHaveLength(2);
  });

  it("un 502 con HTML conserva el status", async () => {
    const client = new PeyClient({ apiKey: "k", fetch: fakeFetch([{ status: 502, body: "<html>Bad Gateway</html>" }]) });
    await expect(client.createQr({ amount: 10, expiration: 600 })).rejects.toMatchObject({ status: 502 });
  });

  it("valida el celular del push", () => {
    const client = new PeyClient({ apiKey: "k", fetch: fakeFetch([]) });
    expect(() => client.createPushNotification({ amount: 10, phoneNumber: "55123" })).toThrow(RangeError);
  });

  it("pagina con nextToken", async () => {
    const calls: Call[] = [];
    const client = new PeyClient({
      apiKey: "k",
      fetch: fakeFetch(
        [
          { status: 200, body: { items: [{ id: "a" }], nextToken: "t2" } },
          { status: 200, body: { items: [{ id: "b" }], nextToken: null } },
        ],
        calls,
      ),
    });
    const ids: string[] = [];
    for await (const tx of client.paginate("/transaction/api-key")) ids.push(tx.id);
    expect(ids).toEqual(["a", "b"]);
    expect(calls[1].url).toContain("nextToken=t2");
  });
});
