import { index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/** Cada cobro que crea el comercio: QR con monto, push o QR fijo de mostrador. */
export const charges = pgTable(
  "charges",
  {
    id: text("id").primaryKey(), // uuid propio; viaja en metadata.chargeId
    kind: text("kind", { enum: ["qr", "pn", "fixed"] }).notNull(),
    peyId: text("pey_id").notNull(), // IDC (qr/fixed) o transactionId (pn)
    amountCents: integer("amount_cents").notNull(), // 0 en el QR fijo
    status: text("status", { enum: ["pending", "paid", "expired"] }).notNull().default("pending"),
    numRef: text("num_ref"),
    qrString: text("qr_string"),
    phone: text("phone"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("charges_pey_id_idx").on(t.peyId), index("charges_status_idx").on(t.status)],
);

/** Pagos confirmados contra el API (nunca solo por el webhook). */
export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(), // cursor para el modo bocina
    transactionId: text("transaction_id").notNull(),
    chargeId: text("charge_id").references(() => charges.id),
    amountCents: integer("amount_cents").notNull(),
    trackingKey: text("tracking_key"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    announcedAt: timestamp("announced_at", { withTimezone: true }),
    raw: jsonb("raw"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payments_transaction_id_idx").on(t.transactionId), index("payments_paid_at_idx").on(t.paidAt)],
);

/** Bitácora de webhooks para deduplicar por webhook-id. */
export const webhookEvents = pgTable("webhook_events", {
  webhookId: text("webhook_id").primaryKey(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  error: text("error"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Intentos fallidos de login por IP (clave "ip:<ip>") y en total (clave "global").
 * Ver lib/rate-limit.ts, que también la crea si no existe.
 */
export const loginAttempts = pgTable("login_attempts", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export type Charge = typeof charges.$inferSelect;
export type Payment = typeof payments.$inferSelect;
