"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import type { MyRewards } from "@/lib/marketing/rewards";
import type { Spin, SpinSource, Wheel } from "@/lib/marketing/wheel";
import { cafeLocale } from "@/i18n/cafe-locale";
import { LANG_COOKIE, LANG_COOKIE_MAX_AGE } from "@/i18n/config";
import {
  notifyNewOrder,
  notifyTableMoved,
  notifyWaiterCall,
  publicCafes,
  requestCustomerCode,
  type PromoCheck,
} from "@/lib/data/services/public-cafes";
import type { Spot } from "@/lib/location/location";
import { tooFarDetail, type PublicTable } from "@/lib/orders/schema";
import {
  CUSTOMER_COOKIE,
  CUSTOMER_COOKIE_MAX_AGE,
  TABLE_COOKIE,
  TABLE_COOKIE_MAX_AGE,
  TABLE_PICK_COOKIE,
} from "@/lib/routing/route";
import { WAITER_NOTE_MAX, WAITER_REASONS, type WaiterCall } from "@/lib/orders/waiter";

/** Remembers the visitor's language on this café's site (host-only cookie, one year). */
export async function setLanguageAction(locale: string): Promise<void> {
  if (!/^[a-z]{2}$/.test(locale)) return;
  (await cookies()).set(LANG_COOKIE, locale, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: LANG_COOKIE_MAX_AGE,
  });
}

const spotSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100_000),
});
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);

/** Location problems of a table order or a table change (shown with a "Try again"). */
export type SpotFailure =
  | { ok: false; error: "location" }
  | { ok: false; error: "tooFar"; distance: number; radius: number };

function spotFailure(code: string, detail?: string): SpotFailure | null {
  if (code === "location_required") return { ok: false, error: "location" };
  if (code === "too_far") return { ok: false, error: "tooFar", ...tooFarDetail(detail) };
  return null;
}

const orderInput = z.object({
  customerName: z.string().trim().max(40),
  /** Optional: the receipt is e-mailed when the café accepts the order. */
  customerEmail: z.union([
    z.literal(""),
    z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254)),
  ]),
  note: z.string().trim().max(300),
  /** Phone position for a table order (compared with the café's, never stored). */
  spot: spotSchema.nullable().optional(),
  /** Hidden field: bots fill it, people don't. */
  website: z.string().max(0),
  /** Promo code typed by the customer ("" = none); checked again by place_order. */
  promoCode: z.string().trim().max(20).optional(),
  /** One of the signed-in customer's vouchers (instead of a promo code). */
  voucherId: z.string().uuid().optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
        choices: z.array(z.string().max(40)).max(72),
        note: z.string().trim().max(140),
      }),
    )
    .min(1)
    .max(30),
});

export type PlaceOrderResult =
  | { ok: true; token: string; number: number }
  | {
      ok: false;
      error: "closed" | "unavailable" | "tooMany" | "name" | "email" | "table" | "generic";
      itemId?: string;
    }
  | { ok: false; error: "promo"; reason: string }
  | { ok: false; error: "voucher"; reason: string }
  | SpotFailure;

/**
 * Sends the cart. The table comes from the QR cookie (never from the browser's form); every price
 * and rule is checked again by place_order.
 */
export async function placeOrderAction(slug: string, input: unknown): Promise<PlaceOrderResult> {
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return {
      ok: false,
      error: field === "customerName" ? "name" : field === "customerEmail" ? "email" : "generic",
    };
  }
  const jar = await cookies();
  const tableCode = jar.get(TABLE_COOKIE)?.value ?? null;
  const tableId = jar.get(TABLE_PICK_COOKIE)?.value ?? null;
  const { locale } = await cafeLocale(slug);
  const r = await publicCafes.placeOrder({
    slug,
    tableCode: tableCode && /^[A-HJKMNP-Z2-9]{6}$/.test(tableCode) ? tableCode : null,
    tableId: isUuid(tableId) ? tableId : null,
    spot: parsed.data.spot ?? null,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail || null,
    items: parsed.data.items,
    note: parsed.data.note,
    locale,
    promoCode: parsed.data.promoCode || null,
    customerToken: jar.get(CUSTOMER_COOKIE)?.value ?? null,
    voucherId: parsed.data.voucherId ?? null,
  });
  if (r.ok) {
    // Push the new order to the café's devices (platform app), after the response.
    after(() => notifyNewOrder(slug, r.token));
    return r;
  }
  const spot = spotFailure(r.code, r.detail);
  if (spot) return spot;
  switch (r.code) {
    case "ordering_closed":
      return { ok: false, error: "closed" };
    case "voucher_invalid":
      return { ok: false, error: "voucher", reason: r.detail ?? "not_found" };
    case "promo_invalid":
      return { ok: false, error: "promo", reason: r.detail ?? "not_found" };
    case "item_unavailable":
      return { ok: false, error: "unavailable", itemId: r.detail };
    case "too_many_orders":
      return { ok: false, error: "tooMany" };
    case "invalid_input":
      return {
        ok: false,
        error:
          r.detail === "customer_name"
            ? "name"
            : r.detail === "customer_email"
              ? "email"
              : r.detail === "table"
                ? "table"
                : "generic",
      };
    default:
      return { ok: false, error: "generic" };
  }
}

const pushKeys = z.object({
  endpoint: z.string().url().startsWith("https://").max(1000),
  p256dh: z.string().min(20).max(200),
  auth: z.string().min(10).max(100),
});

/** This phone gets a push for every update of the order (token = the order's secret). */
export async function saveOrderPushAction(
  slug: string,
  token: string,
  keys: unknown,
): Promise<boolean> {
  const parsed = pushKeys.safeParse(keys);
  if (!parsed.success || !/^[0-9a-f]{32}$/.test(token)) return false;
  return publicCafes.saveOrderPush(slug, token, parsed.data);
}

/** Tables a customer can move to (picker; refreshed on demand). */
export async function freeTablesAction(slug: string): Promise<PublicTable[]> {
  return publicCafes.tables(slug);
}

export type ChooseTableResult = { ok: true; label: string } | { ok: false; error: "taken" };

/**
 * Before sending: remembers a table picked from the list (the cart stays as it is). The location
 * and the "free" rule are checked again when the order is sent.
 */
export async function chooseTableAction(slug: string, tableId: string): Promise<ChooseTableResult> {
  if (!isUuid(tableId)) return { ok: false, error: "taken" };
  const table = (await publicCafes.tables(slug)).find((t) => t.id === tableId);
  if (!table?.free) return { ok: false, error: "taken" };
  (await cookies()).set(TABLE_PICK_COOKIE, tableId, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: TABLE_COOKIE_MAX_AGE,
  });
  return { ok: true, label: table.label };
}

export type MoveOrderResult =
  { ok: true; label: string } | { ok: false; error: "taken" | "closed" | "generic" } | SpotFailure;

/** After sending: moves the order (new → ready) to a free table; the café's devices are told. */
export async function moveOrderAction(
  slug: string,
  token: string,
  tableId: string,
  spot: Spot | null,
): Promise<MoveOrderResult> {
  const s = spot === null ? null : spotSchema.safeParse(spot);
  if (!/^[0-9a-f]{32}$/.test(token) || !isUuid(tableId) || (s && !s.success))
    return { ok: false, error: "generic" };
  const r = await publicCafes.moveTable(slug, token, tableId, s?.success ? s.data : null);
  if (r.ok) {
    // Later orders from this phone go to the new table too.
    (await cookies()).set(TABLE_PICK_COOKIE, tableId, {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: TABLE_COOKIE_MAX_AGE,
    });
    after(() => notifyTableMoved(slug, token));
    return { ok: true, label: r.tableLabel };
  }
  const f = spotFailure(r.code, r.detail);
  if (f) return f;
  if (r.code === "table_taken" || r.code === "invalid_input") return { ok: false, error: "taken" };
  if (r.code === "invalid_status") return { ok: false, error: "closed" };
  return { ok: false, error: "generic" };
}

export type CallWaiterResult =
  | { ok: true; call: WaiterCall }
  | { ok: false; error: "already" | "tooSoon" | "closed" | "generic" };

/** Order page: calls a waiter to the table (staff on duty are notified, devices pushed). */
export async function callWaiterAction(
  slug: string,
  token: string,
  reason: string,
  note: string,
): Promise<CallWaiterResult> {
  const text = typeof note === "string" ? note.trim() : "";
  if (
    !/^[0-9a-f]{32}$/.test(token) ||
    !(WAITER_REASONS as readonly string[]).includes(reason) ||
    text.length > WAITER_NOTE_MAX
  )
    return { ok: false, error: "generic" };
  const r = await publicCafes.callWaiter(slug, token, reason, text);
  if (r.ok) {
    after(() => notifyWaiterCall(slug, token));
    return r;
  }
  if (r.code === "already_called") return { ok: false, error: "already" };
  if (r.code === "too_soon") return { ok: false, error: "tooSoon" };
  if (r.code === "invalid_status") return { ok: false, error: "closed" };
  return { ok: false, error: "generic" };
}

/* ── Promo codes and customer sign-in (marketing add-ons) ─────────────────── */

const cartLines = z
  .array(
    z.object({
      itemId: z.string().uuid(),
      quantity: z.number().int().min(1).max(20),
      choices: z.array(z.string().max(40)).max(72),
    }),
  )
  .min(1)
  .max(30);

/** Preview of a promo code for the cart (signed-in customer from the cookie). */
export async function checkPromoAction(
  slug: string,
  code: string,
  items: unknown,
): Promise<PromoCheck> {
  const lines = cartLines.safeParse(items);
  const c = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!lines.success || !/^[A-Z0-9-]{3,20}$/.test(c)) return { ok: false, reason: "not_found" };
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value ?? null;
  return publicCafes.checkPromo(slug, c, lines.data, token);
}

const emailSchema = z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254));

export type CodeRequestResult =
  { ok: true } | { ok: false; error: "email" | "tooMany" | "generic" };

/** E-mails a 6-digit sign-in code (sent by the platform app). */
export async function requestSignInCodeAction(
  slug: string,
  email: string,
): Promise<CodeRequestResult> {
  const e = emailSchema.safeParse(email);
  if (!e.success) return { ok: false, error: "email" };
  const { locale } = await cafeLocale(slug);
  const r = await requestCustomerCode(slug, e.data, locale);
  if (r === "sent") return { ok: true };
  return { ok: false, error: r === "too_many" ? "tooMany" : r === "invalid" ? "email" : "generic" };
}

/** Checks the code; on success the customer stays signed in on this café's site (180 days). */
export async function verifySignInCodeAction(
  slug: string,
  email: string,
  code: string,
): Promise<{ ok: true; email: string } | { ok: false }> {
  const e = emailSchema.safeParse(email);
  if (!e.success || typeof code !== "string" || !/^\d{6}$/.test(code.trim())) return { ok: false };
  const token = await publicCafes.verifyCustomerCode(slug, e.data, code.trim());
  if (!token) return { ok: false };
  (await cookies()).set(CUSTOMER_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: CUSTOMER_COOKIE_MAX_AGE,
  });
  return { ok: true, email: e.data };
}

/** The signed-in customer of this café, or null. */
export async function customerAction(slug: string): Promise<{ email: string } | null> {
  return publicCafes.customer(slug, (await cookies()).get(CUSTOMER_COOKIE)?.value ?? null);
}

export async function signOutCustomerAction(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (token) await publicCafes.customerSignOut(token);
  jar.delete(CUSTOMER_COOKIE);
}

/* ── Loyalty (rewards sheet, vouchers in the cart) ───────────────────────── */

const customerToken = async () => (await cookies()).get(CUSTOMER_COOKIE)?.value ?? null;

/** Points, rewards and vouchers of the signed-in customer (null: not signed in). */
export async function myRewardsAction(slug: string): Promise<MyRewards | null> {
  return publicCafes.rewards(slug, await customerToken());
}

/** Swaps points for a reward; returns the new account state. */
export async function redeemRewardAction(
  slug: string,
  rewardId: string,
): Promise<
  { ok: true; rewards: MyRewards | null } | { ok: false; error: "notEnough" | "generic" }
> {
  const token = await customerToken();
  if (!token || !isUuid(rewardId)) return { ok: false, error: "generic" };
  const r = await publicCafes.redeem(slug, token, rewardId);
  if (r !== "ok") return { ok: false, error: r === "not_enough" ? "notEnough" : "generic" };
  return { ok: true, rewards: await publicCafes.rewards(slug, token) };
}

/** Leaves this café's program (points and rewards here are deleted) and signs out. */
export async function leaveProgramAction(slug: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (token) await publicCafes.leaveProgram(slug, token);
  jar.delete(CUSTOMER_COOKIE);
}

/** Discount of a voucher for the cart (preview: place_order checks it again). */
export async function checkVoucherAction(
  slug: string,
  voucherId: string,
  items: unknown,
): Promise<{ ok: true; discount: number } | { ok: false; reason: "not_found" | "item_missing" }> {
  const token = await customerToken();
  const lines = cartLines.safeParse(items);
  if (!token || !isUuid(voucherId) || !lines.success) return { ok: false, reason: "not_found" };
  return publicCafes.checkVoucher(slug, token, voucherId, lines.data);
}

/* ── Lucky wheel ─────────────────────────────────────────────────────────── */

const orderToken = (t: unknown) => (typeof t === "string" && /^[0-9a-f]{32}$/.test(t) ? t : null);

/** The wheel and what the signed-in customer may do now. */
export async function wheelAction(slug: string, order?: string | null): Promise<Wheel> {
  return publicCafes.wheel(slug, await customerToken(), orderToken(order));
}

/** Spins: the prize is drawn by the database. */
export async function spinAction(
  slug: string,
  source: SpinSource,
  order?: string | null,
): Promise<{ ok: true; spin: Spin } | { ok: false; error: "used" | "not_enough" | "error" }> {
  const token = await customerToken();
  if (!token || !["order", "daily", "points"].includes(source))
    return { ok: false, error: "error" };
  return publicCafes.spin(slug, token, source, orderToken(order));
}
