import type {
  CreatePushInput,
  CreatePushResponse,
  CreateQrInput,
  CreateQrResponse,
  Page,
  Transaction,
} from "./types";

export class PeyError extends Error {
  readonly type: string;
  readonly requestId: string | null;
  readonly status: number;
  constructor(message: string, type: string, requestId: string | null, status: number) {
    super(message);
    this.name = "PeyError";
    this.type = type;
    this.requestId = requestId;
    this.status = status;
  }
}

export interface PeyClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch; // inyectable para pruebas
  defaultQrExpiration?: number;
  /**
   * Cuenta CoDi (ULID) donde caen los cobros QR y push cuando la llamada no trae
   * `bankAccountId`. Sirve para usar la CLABE de prueba de pey mientras se activa
   * la propia. Vacío = el cobro cae en la cuenta ligada a la API key.
   */
  defaultBankAccountId?: string;
}

const MIN_EXPIRATION = 360;

function assertExpiration(seconds: number): void {
  if (!Number.isInteger(seconds) || seconds < 0 || (seconds > 0 && seconds < MIN_EXPIRATION)) {
    throw new RangeError(
      `expiration debe ser 0 (no expira) o un entero >= ${MIN_EXPIRATION}; se recibió ${seconds}`,
    );
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Cliente mínimo del API de pey.
 * - Los GET se reintentan ante 5xx o error de red.
 * - Los POST NUNCA se reintentan: la API no tiene idempotency key y un
 *   reintento tras timeout podría crear un cobro doble.
 */
export class PeyClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultQrExpiration: number;
  private readonly defaultBankAccountId: string | undefined;

  constructor(opts: PeyClientOptions) {
    if (!opts.apiKey) throw new Error("PEY_API_KEY es obligatorio");
    this.defaultQrExpiration = opts.defaultQrExpiration ?? 900;
    this.defaultBankAccountId = opts.defaultBankAccountId?.trim() || undefined;
    assertExpiration(this.defaultQrExpiration);
    this.apiKey = opts.apiKey;
    this.baseUrl = (opts.baseUrl ?? "https://api.pey.mx").replace(/\/$/, "");
    this.timeoutMs = opts.timeoutMs ?? 20_000;
    this.fetchImpl = opts.fetch ?? fetch;
  }

  private async send<T>(
    method: "GET" | "POST",
    path: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ): Promise<T> {
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(query ?? {})) if (v) url.searchParams.set(k, v);

    const res = await this.fetchImpl(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(this.timeoutMs),
      cache: "no-store",
    });

    const text = await res.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      // Un 502/504 puede traer HTML: conservamos el status.
      if (res.ok) throw new PeyError("pey respondió algo que no es JSON", "INVALID_RESPONSE", null, res.status);
    }
    if (res.ok) return json as T;

    const err = json?.error ?? {};
    throw new PeyError(
      err.message ?? `Falló la petición a pey (${res.status})`,
      err.type ?? "UNKNOWN",
      err.requestId ?? null,
      res.status,
    );
  }

  private async get<T>(path: string, query?: Record<string, string | undefined>, attempts = 3): Promise<T> {
    for (let i = 1; ; i++) {
      try {
        return await this.send<T>("GET", path, undefined, query);
      } catch (e) {
        const retryable = !(e instanceof PeyError) || e.status >= 500;
        if (!retryable || i >= attempts) throw e;
        await sleep(200 * 2 ** i);
      }
    }
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>("POST", path, body);
  }

  /** Agrega la cuenta por defecto si la llamada no trae `bankAccountId`. */
  private withBankAccount<T extends { bankAccountId?: string }>(input: T): T {
    const bankAccountId = input.bankAccountId || this.defaultBankAccountId;
    return bankAccountId ? { ...input, bankAccountId } : input;
  }

  /** Sin `expiration` pey crea un QR que nunca expira; por eso aplicamos un default. */
  createQr(input: CreateQrInput) {
    const expiration = input.expiration ?? this.defaultQrExpiration;
    assertExpiration(expiration);
    return this.post<CreateQrResponse>("/codi/qr", {
      ...this.withBankAccount(input),
      amount: round2(input.amount),
      expiration,
    });
  }

  createPushNotification(input: CreatePushInput) {
    const expiration = input.expiration ?? MIN_EXPIRATION;
    if (!Number.isInteger(expiration) || expiration < MIN_EXPIRATION) {
      throw new RangeError(`La expiración del push debe ser un entero >= ${MIN_EXPIRATION}`);
    }
    if (!/^[0-9]{10}$/.test(input.phoneNumber)) {
      throw new RangeError("phoneNumber debe tener 10 dígitos");
    }
    return this.post<CreatePushResponse>("/codi/pn", {
      ...this.withBankAccount(input),
      amount: round2(input.amount),
      expiration,
    });
  }

  getTransaction(id: string) {
    return this.get<Transaction>(`/transaction/${encodeURIComponent(id)}`);
  }

  getPage(path: string, nextToken?: string | null) {
    return this.get<Page<Transaction>>(path, { nextToken: nextToken ?? undefined });
  }

  /** Rutas: /transaction/api-key, /transaction/codi/qr/{idc} */
  async *paginate(path: string, maxPages = 10): AsyncGenerator<Transaction> {
    let nextToken: string | null = null;
    let pages = 0;
    do {
      const page: Page<Transaction> = await this.getPage(path, nextToken);
      yield* page.items;
      nextToken = page.nextToken;
      pages++;
    } while (nextToken && pages < maxPages);
  }
}

let singleton: PeyClient | null = null;

/** Cliente con la API key del entorno (modelo de una sola key). */
export function getPeyClient(): PeyClient {
  if (!singleton) {
    singleton = new PeyClient({
      apiKey: process.env.PEY_API_KEY ?? "",
      baseUrl: process.env.PEY_BASE_URL,
      defaultBankAccountId: process.env.PEY_BANK_ACCOUNT_ID,
    });
  }
  return singleton;
}
