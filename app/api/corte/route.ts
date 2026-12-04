import { and, asc, gte, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { payments } from "@/lib/db/schema";
import { centsToPesos } from "@/lib/money";

// CDMX no tiene horario de verano desde 2022: UTC−6 fijo.
const MX_OFFSET_HOURS = 6;

function dayRange(date: string | null): { start: Date; end: Date; label: string } {
  const now = new Date(Date.now() - MX_OFFSET_HOURS * 3600_000);
  const label = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : now.toISOString().slice(0, 10);
  const [y, m, d] = label.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, MX_OFFSET_HOURS));
  return { start, end: new Date(start.getTime() + 86_400_000), label };
}

/** GET /api/corte?date=YYYY-MM-DD[&format=csv] */
export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const { start, end, label } = dayRange(params.get("date"));

  const rows = await db()
    .select({
      transactionId: payments.transactionId,
      amountCents: payments.amountCents,
      trackingKey: payments.trackingKey,
      paidAt: payments.paidAt,
    })
    .from(payments)
    .where(and(gte(payments.paidAt, start), lt(payments.paidAt, end)))
    .orderBy(asc(payments.paidAt));

  const totalCents = rows.reduce((s, r) => s + r.amountCents, 0);

  if (params.get("format") === "csv") {
    const hora = (d: Date) =>
      d.toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour12: false });
    const lines = [
      "hora,monto,clave_rastreo,transaccion",
      ...rows.map((r) => [hora(r.paidAt), centsToPesos(r.amountCents).toFixed(2), r.trackingKey ?? "", r.transactionId].join(",")),
      `TOTAL,${centsToPesos(totalCents).toFixed(2)},,`,
    ];
    return new Response("﻿" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="corte-${label}.csv"`,
      },
    });
  }

  return Response.json({
    date: label,
    count: rows.length,
    totalCents,
    items: rows.map((r) => ({ ...r, paidAt: r.paidAt.toISOString() })),
  });
}
