// COPY of super-admin-app/src/lib/orders/schema.ts — change it there first, then copy it here.
import { z } from "zod";

/* Orders as returned by get_my_orders / get_public_order (see migration 20261120161443_orders). */

export const ORDER_STATUSES = [
  "new",
  "accepted",
  "preparing",
  "ready",
  "served",
  "declined",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const OPEN_STATUSES: readonly OrderStatus[] = ["new", "accepted", "preparing", "ready"];

const num = z.coerce.number();

export const orderSchema = z.object({
  id: z.string().nullable().optional(),
  number: num,
  kind: z.enum(["table", "takeaway"]),
  tableLabel: z.string().nullable(),
  /** Previous table after a move. */
  movedFromLabel: z.string().nullable().optional(),
  customerName: z.string(),
  note: z.string(),
  status: z.enum(ORDER_STATUSES),
  declineReason: z.string(),
  subtotal: num,
  /** Promo code discount (0 = none) and its code; total = what the customer pays. */
  discount: num.default(0),
  total: num.optional(),
  promoCode: z.string().nullable().optional(),
  /** What the discount is: the promo code or the reward's name. */
  discountLabel: z.string().nullable().optional(),
  /** Loyalty points this order earned (once served). */
  pointsEarned: num.nullable().optional(),
  currency: z.string(),
  isPaid: z.boolean(),
  locale: z.string(),
  createdAt: z.string(),
  acceptedAt: z.string().nullable(),
  readyAt: z.string().nullable(),
  servedAt: z.string().nullable(),
  closedAt: z.string().nullable(),
  items: z.array(
    z.object({
      itemId: z.string().nullable(),
      name: z.string(),
      unitPrice: num,
      options: z.array(z.object({ group: z.string(), choice: z.string(), price: num })).catch([]),
      quantity: num,
      note: z.string(),
      lineTotal: num,
    }),
  ),
});
export type Order = z.infer<typeof orderSchema>;

export const openingSchema = z.object({
  openNow: z.boolean(),
  closesAt: z.string().optional(),
  opensAt: z.string().optional(),
  /** 0 = Monday. */
  opensDay: z.number().optional(),
});
export type Opening = z.infer<typeof openingSchema>;

export const boardSchema = z.object({
  acceptingOrders: z.boolean(),
  ordering: openingSchema,
  today: z.string(),
  orders: z.array(orderSchema),
});
export type Board = z.infer<typeof boardSchema>;

/** Next step of the board's main button (null = no forward step). */
export function nextStatus(s: OrderStatus): OrderStatus | null {
  return s === "new"
    ? "accepted"
    : s === "accepted"
      ? "preparing"
      : s === "preparing"
        ? "ready"
        : s === "ready"
          ? "served"
          : null;
}

/** Board column of an open order. */
export function columnOf(s: OrderStatus): "new" | "progress" | "ready" | null {
  return s === "new"
    ? "new"
    : s === "accepted" || s === "preparing"
      ? "progress"
      : s === "ready"
        ? "ready"
        : null;
}

/** What the customer pays (orders before discounts existed have no total). */
export const orderTotal = (o: { subtotal: number; discount?: number; total?: number }) =>
  o.total ?? o.subtotal - (o.discount ?? 0);

/** Day totals: counted orders exclude declined/cancelled. */
export function dayTotals(orders: Order[]) {
  const counted = orders.filter((o) => o.status !== "declined" && o.status !== "cancelled");
  return {
    count: counted.length,
    revenue: Math.round(counted.reduce((n, o) => n + orderTotal(o), 0) * 1000) / 1000,
    unpaid: counted.filter((o) => !o.isPaid).length,
  };
}

/** A table customers can pick (get_public_tables): labels only, never QR codes. */
export const publicTableSchema = z.object({
  id: z.string(),
  label: z.string(),
  seats: z.coerce.number(),
  area: z.string(),
  free: z.boolean(),
});
export type PublicTable = z.infer<typeof publicTableSchema>;

/** Free tables grouped by area (database order kept); `current` stays listed, marked by the picker. */
export function groupTables(tables: PublicTable[], currentLabel: string | null) {
  const groups: { area: string; tables: PublicTable[] }[] = [];
  for (const t of tables) {
    if (!t.free && t.label !== currentLabel) continue;
    const g = groups.find((x) => x.area === t.area);
    if (g) g.tables.push(t);
    else groups.push({ area: t.area, tables: [t] });
  }
  return groups;
}

/** "too_far" detail from the database: {"distance": m, "radius": m}. */
export function tooFarDetail(detail: string | undefined): { distance: number; radius: number } {
  try {
    const d = JSON.parse(detail ?? "") as { distance?: unknown; radius?: unknown };
    return { distance: Number(d.distance) || 0, radius: Number(d.radius) || 0 };
  } catch {
    return { distance: 0, radius: 0 };
  }
}
