// Tipos del contrato de pey (OpenAPI 2026-10-20).
// Montos en pesos MXN con decimales; fechas en Unix segundos.
// Si algo no cuadra, manda la spec: https://docs.pey.mx/openapi.json

export type Metadata = Record<string, string | number | boolean | null>;

export interface CreateQrInput {
  amount: number; // >= 0; 0 = monto libre
  concept?: string;
  expiration?: number; // 0 = no expira; si se fija, >= 360
  numRef?: string; // ^[0-9]{1,7}$
  generateImage?: boolean;
  bankAccountId?: string;
  metadata?: Metadata;
}
export interface CreateQrResponse {
  id: string; // IDC de Banxico
  qrString: string; // se codifica tal cual, sin parsear
  qrImage: string | null;
}

export interface CreatePushInput {
  amount: number; // > 0 y <= 1,000,000
  phoneNumber: string; // ^[0-9]{10}$
  concept?: string;
  expiration?: number; // >= 360, default 360
  numRef?: string;
  bankAccountId?: string;
  metadata?: Metadata;
}
export interface CreatePushResponse {
  transactionId: string; // ULID
  codiId: string; // folio Banxico de 20 dígitos
}

export interface AmountBreakdown {
  base: number;
  tip?: number;
  fee?: number;
}

export interface TransactionMetadata {
  clabe?: string;
  bankCode?: number;
  accountType?: number;
  description?: string;
  trackingKey?: string; // clave de rastreo Banxico
  externalMetadata?: Record<string, string>; // siempre strings
}

export interface Transaction {
  id: string;
  status: "PENDING" | "PAID";
  amount: number;
  amountBreakdown: AmountBreakdown;
  currency: string;
  paymentMethod: "CARD" | "CODI";
  payableType?: "PAYMENT_LINK" | "API_CODI_QR" | "API_CODI_PN";
  payableId?: string;
  description?: string;
  applicationFee?: number | null;
  dateCreated: number;
  datePaid?: number;
  metadata?: TransactionMetadata;
}

export interface Page<T> {
  items: T[];
  nextToken: string | null;
}

interface CodiPaymentBase {
  amount: number;
  apiKeyId: string;
  bankAccountId?: string;
  concept: string;
  datePaid: number;
  metadata: TransactionMetadata;
  numRef: string;
  transactionId: string;
}

export type CodiPaymentEvent =
  | (CodiPaymentBase & { type: "codi.qr.payment_received"; codiQrId: string })
  | (CodiPaymentBase & { type: "codi.pn.payment_received" });

// Otros tipos (links de pago, cuentas) no los usamos, pero pueden llegar.
export type PeyWebhookEvent = CodiPaymentEvent | { type: string; [k: string]: unknown };

export function isCodiPaymentEvent(e: PeyWebhookEvent): e is CodiPaymentEvent {
  return e.type === "codi.qr.payment_received" || e.type === "codi.pn.payment_received";
}
