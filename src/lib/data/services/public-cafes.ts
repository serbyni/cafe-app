import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { themeSeed } from "@/lib/cafes/theme";
import { isCafeSlug } from "@/lib/routing/host";
import { publicEnv } from "@/lib/env";
import { occasionUrl } from "@/lib/occasions/assets";
import { publicOccasionSchema, resolveAssets, type OccasionDecor } from "@/lib/occasions/schema";
import { rpcPublic } from "@/lib/supabase/public";
import { parseHours, parseWebsite, type OpeningDay, type Website } from "@/lib/website/schema";
import { publicMenuSchema, type PublicMenu } from "@/lib/menu/public";
import type { Spot } from "@/lib/location/location";
import {
  openingSchema,
  orderSchema,
  publicTableSchema,
  type Order,
  type PublicTable,
} from "@/lib/orders/schema";
import { z } from "zod";
import { myRewardsSchema, type MyRewards } from "@/lib/marketing/rewards";
import {
  spinSchema,
  wheelSchema,
  type Spin,
  type SpinSource,
  type Wheel,
} from "@/lib/marketing/wheel";

const orderingSchema = openingSchema.extend({ acceptingOrders: z.boolean() });
export type Ordering = z.infer<typeof orderingSchema>;
import { unwrap } from "../errors";
import { waiterCallSchema, type WaiterCall } from "@/lib/orders/waiter";

/** What a café shows its customers (get_public_cafe). Suspended cafés: name + colours only. */
export type PublicCafe =
  | {
      status: "active";
      /** Languages the café offers, its main language first. */
      locales: string[];
      slug: string;
      name: string;
      seed: string;
      locale: string;
      currency: string;
      countryCode: string;
      city: string | null;
      address: string | null;
      latitude: number | null;
      longitude: number | null;
      phone: string | null;
      email: string | null;
      facebook: string | null;
      instagram: string | null;
      /** Published website; null = the owner never published one (the page shows defaults). */
      website: Website | null;
      /** Settings → Opening hours (footer); null = none set. */
      openingHours: OpeningDay[] | null;
    }
  | {
      status: "suspended";
      slug: string;
      name: string;
      seed: string;
      locale: string;
      locales: string[];
    };

/** Cache tag of one café's public data (for on-demand refresh later). */
export const cafeTag = (slug: string) => `cafe:${slug}`;

/**
 * Cached per café ("minutes" profile: refreshed every minute), so changes saved in the
 * owner's Settings (or a published website) appear within about a minute. Session-less client: public data only.
 */
async function cachedPublicCafe(slug: string): Promise<PublicCafe | null> {
  "use cache";
  cacheTag(cafeTag(slug));
  cacheLife("minutes");
  const [r] = unwrap("get_public_cafe", await rpcPublic("get_public_cafe", { p_slug: slug }));
  if (!r) return null;
  const base = {
    slug: r.slug,
    name: r.name,
    seed: themeSeed(r.theme),
    locale: r.default_locale,
    // Main language first (older rows / missing list → just the main language).
    locales: r.locales?.length ? r.locales : [r.default_locale],
  };
  if (r.status !== "active") return { ...base, status: "suspended" };
  return {
    ...base,
    status: "active",
    currency: r.currency,
    countryCode: r.country_code,
    city: r.city,
    address: r.address,
    latitude: r.latitude,
    longitude: r.longitude,
    phone: r.phone,
    email: r.contact_email,
    facebook: r.facebook_url,
    instagram: r.instagram_url,
    website: parseWebsite(r.website),
    openingHours: parseHours(r.opening_hours),
  };
}

/** Name of a live table code of this café ("T7"), cached like the café data. */
async function cachedTableLabel(slug: string, code: string): Promise<string | null> {
  "use cache";
  cacheTag(cafeTag(slug));
  cacheLife("minutes");
  const [r] = unwrap(
    "get_public_table",
    await rpcPublic("get_public_table", { p_slug: slug, p_code: code }),
  );
  return r?.label ?? null;
}

/** Customer menu, cached like the café data (sold-out changes show within about a minute). */
async function cachedMenu(slug: string): Promise<PublicMenu | null> {
  "use cache";
  cacheTag(cafeTag(slug));
  cacheLife("minutes");
  const raw = unwrap("get_public_menu", await rpcPublic("get_public_menu", { p_slug: slug }));
  if (!raw) return null;
  const parsed = publicMenuSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("[data] get_public_menu: unexpected shape", parsed.error.issues.slice(0, 3));
    return null;
  }
  return parsed.data;
}

/** What the café offers its customers (marketing add-ons), cached like the café data. */
export type PublicMarketing = { promo: boolean; loyalty: boolean; wheel: boolean; signIn: boolean };
const NO_MARKETING: PublicMarketing = { promo: false, loyalty: false, wheel: false, signIn: false };
const marketingSchema = z.object({
  promo: z.boolean(),
  loyalty: z.boolean(),
  wheel: z.boolean(),
  signIn: z.boolean(),
});

async function cachedMarketing(slug: string): Promise<PublicMarketing> {
  "use cache";
  cacheTag(cafeTag(slug));
  cacheLife("minutes");
  const raw = unwrap(
    "get_public_marketing",
    await rpcPublic("get_public_marketing", { p_slug: slug }),
  );
  const parsed = marketingSchema.safeParse(raw);
  return parsed.success ? parsed.data : NO_MARKETING;
}

/** The café's occasion decorations today (its local date), or null. */
async function cachedOccasion(slug: string): Promise<OccasionDecor | null> {
  "use cache";
  cacheTag(cafeTag(slug));
  // A period starts or ends at midnight: refresh within minutes.
  cacheLife("minutes");
  const { data, error } = await rpcPublic("get_public_occasion", { p_slug: slug });
  if (error) return null;
  const parsed = publicOccasionSchema.safeParse(data);
  if (!parsed.success || !parsed.data) return null;
  const o = parsed.data;
  return {
    key: o.key,
    greeting: o.greeting,
    parts: o.parts,
    assets: resolveAssets(o.assets, occasionUrl),
  };
}

/** Result of a promo code check (preview: place_order checks it again). */
export type PromoCheck =
  | { ok: true; code: string; discount: number; subtotal: number }
  | {
      ok: false;
      reason:
        | "not_found"
        | "not_started"
        | "expired"
        | "used_up"
        | "min_subtotal"
        | "sign_in"
        | "per_customer"
        | "item_missing";
      minSubtotal?: number;
    };
const promoCheckSchema = z.union([
  z.object({
    ok: z.literal(true),
    code: z.string(),
    discount: z.coerce.number(),
    subtotal: z.coerce.number(),
  }),
  z.object({
    ok: z.literal(false),
    reason: z
      .enum([
        "not_found",
        "not_started",
        "expired",
        "used_up",
        "min_subtotal",
        "sign_in",
        "per_customer",
        "item_missing",
      ])
      .catch("not_found"),
    minSubtotal: z.coerce.number().optional(),
  }),
]);

/** Public café data for the café pages (anyone, signed in or not). */
export class PublicCafesService {
  /** The café with this address, or null when it does not exist. */
  get(slug: string): Promise<PublicCafe | null> {
    if (!isCafeSlug(slug)) return Promise.resolve(null);
    return cachedPublicCafe(slug);
  }

  /** Seasonal decorations the café shows today (Ramadan, Christmas…), or null. */
  occasion(slug: string): Promise<OccasionDecor | null> {
    if (!isCafeSlug(slug)) return Promise.resolve(null);
    return cachedOccasion(slug);
  }

  /** Marketing add-ons the café offers (promo codes, loyalty, wheel; sign-in if any). */
  marketing(slug: string): Promise<PublicMarketing> {
    if (!isCafeSlug(slug)) return Promise.resolve(NO_MARKETING);
    return cachedMarketing(slug);
  }

  /** Is the promo code valid for this cart, and how much off? (Never cached.) */
  async checkPromo(
    slug: string,
    code: string,
    items: { itemId: string; quantity: number; choices: string[] }[],
    customerToken: string | null,
  ): Promise<PromoCheck> {
    const { data, error } = await rpcPublic("check_promo_code", {
      p_slug: slug,
      p_code: code,
      p_items: items,
      p_token: customerToken as string,
    });
    if (error) return { ok: false, reason: "not_found" };
    const parsed = promoCheckSchema.safeParse(data);
    return parsed.success ? parsed.data : { ok: false, reason: "not_found" };
  }

  /** Checks a sign-in code; returns the new session token or null. */
  async verifyCustomerCode(slug: string, email: string, code: string): Promise<string | null> {
    const { data, error } = await rpcPublic("verify_customer_code", {
      p_slug: slug,
      p_email: email,
      p_code: code,
    });
    if (error) return null;
    const r = data as { ok?: boolean; token?: string } | null;
    return r?.ok && typeof r.token === "string" ? r.token : null;
  }

  /** The signed-in customer of this café ({email}) or null. */
  async customer(slug: string, token: string | null): Promise<{ email: string } | null> {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
    const { data, error } = await rpcPublic("get_customer_me", { p_slug: slug, p_token: token });
    if (error || !data) return null;
    const email = (data as { email?: unknown }).email;
    return typeof email === "string" ? { email } : null;
  }

  /** The signed-in customer's points, rewards and vouchers (null: not signed in). */
  async rewards(slug: string, token: string | null): Promise<MyRewards | null> {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
    const { data, error } = await rpcPublic("get_my_rewards", { p_slug: slug, p_token: token });
    if (error || !data) return null;
    const parsed = myRewardsSchema.safeParse(data);
    if (!parsed.success) {
      console.error("[data] get_my_rewards: unexpected shape", parsed.error.issues.slice(0, 3));
      return null;
    }
    return parsed.data;
  }

  /** Swaps points for a reward; "ok" | "not_enough" | "error". */
  async redeem(
    slug: string,
    token: string,
    rewardId: string,
  ): Promise<"ok" | "not_enough" | "error"> {
    const { error } = await rpcPublic("redeem_reward", {
      p_slug: slug,
      p_token: token,
      p_reward: rewardId,
    });
    if (!error) return "ok";
    return error.message?.includes("not_enough_points") ? "not_enough" : "error";
  }

  async leaveProgram(slug: string, token: string): Promise<void> {
    await rpcPublic("leave_cafe_program", { p_slug: slug, p_token: token });
  }

  /** Discount of one of the customer's vouchers for this cart. */
  async checkVoucher(
    slug: string,
    token: string,
    voucherId: string,
    items: { itemId: string; quantity: number; choices: string[] }[],
  ): Promise<{ ok: true; discount: number } | { ok: false; reason: "not_found" | "item_missing" }> {
    const { data, error } = await rpcPublic("check_voucher", {
      p_slug: slug,
      p_token: token,
      p_voucher: voucherId,
      p_items: items,
    });
    const r = data as { ok?: boolean; discount?: number | string; reason?: string } | null;
    if (error || !r) return { ok: false, reason: "not_found" };
    if (r.ok) return { ok: true, discount: Number(r.discount ?? 0) };
    return { ok: false, reason: r.reason === "item_missing" ? "item_missing" : "not_found" };
  }

  /** The wheel and what the customer may do now (orderToken: an after-order spin). */
  async wheel(slug: string, token: string | null, orderToken: string | null): Promise<Wheel> {
    const { data, error } = await rpcPublic("get_wheel", {
      p_slug: slug,
      p_token: token as string,
      p_order_token: orderToken as string,
    });
    const parsed = wheelSchema.safeParse(data);
    return !error && parsed.success ? parsed.data : { enabled: false };
  }

  /** Spins (the database draws the prize). Errors: "used" | "not_enough" | "error". */
  async spin(
    slug: string,
    token: string,
    source: SpinSource,
    orderToken: string | null,
  ): Promise<{ ok: true; spin: Spin } | { ok: false; error: "used" | "not_enough" | "error" }> {
    const { data, error } = await rpcPublic("spin_wheel", {
      p_slug: slug,
      p_token: token,
      p_source: source,
      p_order_token: orderToken as string,
    });
    if (error) {
      if (error.message?.includes("not_enough_points")) return { ok: false, error: "not_enough" };
      if (error.message?.includes("not_allowed")) return { ok: false, error: "used" };
      return { ok: false, error: "error" };
    }
    const parsed = spinSchema.safeParse(data);
    return parsed.success ? { ok: true, spin: parsed.data } : { ok: false, error: "error" };
  }

  async customerSignOut(token: string): Promise<void> {
    await rpcPublic("customer_sign_out", { p_token: token });
  }

  /** The menu (visible categories with visible priced items), or null (inactive café). */
  menu(slug: string): Promise<PublicMenu | null> {
    if (!isCafeSlug(slug)) return Promise.resolve(null);
    return cachedMenu(slug);
  }

  /** Table name for a scanned table code, or null (unknown, retired or switched off). */
  tableLabel(slug: string, code: string | undefined): Promise<string | null> {
    if (!code || !isCafeSlug(slug) || !/^[A-HJKMNP-Z2-9]{6}$/.test(code))
      return Promise.resolve(null);
    return cachedTableLabel(slug, code);
  }

  /** Can customers order right now? (owner's switch + opening hours; never cached). */
  async ordering(slug: string): Promise<Ordering | null> {
    if (!isCafeSlug(slug)) return null;
    const { data, error } = await rpcPublic("get_public_ordering", { p_slug: slug });
    if (error || !data) return null;
    const parsed = orderingSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  }

  /** A customer's order, by its secret token (never cached: it changes live). */
  async order(slug: string, token: string): Promise<Order | null> {
    if (!isCafeSlug(slug) || !/^[0-9a-f]{32}$/.test(token)) return null;
    const { data, error } = await rpcPublic("get_public_order", { p_slug: slug, p_token: token });
    if (error || !data) return null;
    const parsed = orderSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  }

  /** The customer's current waiter call (open or accepted), or null. */
  async waiterCall(slug: string, token: string): Promise<WaiterCall | null> {
    if (!isCafeSlug(slug) || !/^[0-9a-f]{32}$/.test(token)) return null;
    const { data, error } = await rpcPublic("get_public_waiter_call", {
      p_slug: slug,
      p_token: token,
    });
    if (error || !data) return null;
    const parsed = waiterCallSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  }

  /**
   * Calls a waiter to the order's table (token = the proof). Errors keep the database code:
   * invalid_status (order closed) | already_called | too_soon | invalid_input | forbidden.
   */
  async callWaiter(
    slug: string,
    token: string,
    reason: string,
    note: string,
  ): Promise<{ ok: true; call: WaiterCall } | { ok: false; code: string }> {
    const { data, error } = await rpcPublic("call_waiter", {
      p_slug: slug,
      p_token: token,
      p_reason: reason,
      p_note: note,
    });
    if (error) return { ok: false, code: error.message };
    const parsed = waiterCallSchema.safeParse(data);
    return parsed.success ? { ok: true, call: parsed.data } : { ok: false, code: "unknown" };
  }

  /** Saves this phone for push notifications of the order (needs the order's secret token). */
  async saveOrderPush(
    slug: string,
    token: string,
    keys: { endpoint: string; p256dh: string; auth: string },
  ): Promise<boolean> {
    const { error } = await rpcPublic("save_order_push_subscription", {
      p_slug: slug,
      p_token: token,
      p_endpoint: keys.endpoint,
      p_p256dh: keys.p256dh,
      p_auth: keys.auth,
    });
    return !error;
  }

  /** Active tables with whether they are free right now (never cached). */
  async tables(slug: string): Promise<PublicTable[]> {
    if (!isCafeSlug(slug)) return [];
    const { data, error } = await rpcPublic("get_public_tables", { p_slug: slug });
    if (error || !data) return [];
    const parsed = z.array(publicTableSchema).safeParse(data);
    return parsed.success ? parsed.data : [];
  }

  /** Moves an open table order to a free table (order token = the proof; phone near the café). */
  async moveTable(
    slug: string,
    token: string,
    tableId: string,
    spot: Spot | null,
  ): Promise<{ ok: true; tableLabel: string } | { ok: false; code: string; detail?: string }> {
    const { data, error } = await rpcPublic("move_order_table", {
      p_slug: slug,
      p_token: token,
      p_table_id: tableId,
      p_lat: spot?.lat ?? null,
      p_lng: spot?.lng ?? null,
      p_accuracy: spot?.accuracy ?? null,
    });
    if (error) return { ok: false, code: error.message, detail: error.details };
    const r = data as { tableLabel?: string } | null;
    return r?.tableLabel ? { ok: true, tableLabel: r.tableLabel } : { ok: false, code: "unknown" };
  }

  /** Sends a cart. Errors keep the database code (+ detail: field or item id). */
  async placeOrder(input: {
    slug: string;
    tableCode: string | null;
    /** Table picked from the list (wins over the scanned code). */
    tableId: string | null;
    spot: Spot | null;
    customerName: string;
    customerEmail: string | null;
    items: { itemId: string; quantity: number; choices: string[]; note: string }[];
    note: string;
    locale: string;
    promoCode?: string | null;
    customerToken?: string | null;
    voucherId?: string | null;
  }): Promise<
    { ok: true; token: string; number: number } | { ok: false; code: string; detail?: string }
  > {
    const { data, error } = await rpcPublic("place_order", {
      p_slug: input.slug,
      p_table_code: input.tableCode,
      p_table_id: input.tableId,
      p_lat: input.spot?.lat ?? null,
      p_lng: input.spot?.lng ?? null,
      p_accuracy: input.spot?.accuracy ?? null,
      p_customer_name: input.customerName,
      p_customer_email: input.customerEmail,
      p_items: input.items,
      p_note: input.note,
      p_locale: input.locale,
      p_promo_code: input.promoCode ?? null,
      p_customer_token: input.customerToken ?? null,
      p_voucher_id: input.voucherId ?? null,
    });
    if (error) {
      const e = error as { message: string; details?: string };
      return { ok: false, code: e.message, detail: e.details };
    }
    const r = data as { token?: string; number?: number } | null;
    return r?.token
      ? { ok: true, token: r.token, number: r.number ?? 0 }
      : { ok: false, code: "unknown" };
  }
}

export const publicCafes = new PublicCafesService();

/**
 * Asks the platform app to push a new order to the café's devices. The order token is the
 * secret; the platform sends at most once. Failures are ignored (the board still updates live).
 */
export async function notifyNewOrder(slug: string, token: string): Promise<void> {
  try {
    await fetch(new URL("/api/push/new-order", publicEnv().NEXT_PUBLIC_PLATFORM_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, token }),
      cache: "no-store",
    });
  } catch {
    /* platform unreachable: no push for this order */
  }
}

/**
 * Asks the platform app to e-mail a sign-in code to a customer (it creates the code and sends
 * it; the café site never sees it). "sent" | "too_many" | "invalid" | "unavailable".
 */
export async function requestCustomerCode(
  slug: string,
  email: string,
  locale: string,
): Promise<"sent" | "too_many" | "invalid" | "unavailable"> {
  try {
    const r = await fetch(new URL("/api/customers/code", publicEnv().NEXT_PUBLIC_PLATFORM_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, email, locale }),
      cache: "no-store",
    });
    if (r.status === 204) return "sent";
    if (r.status === 429) return "too_many";
    if (r.status === 400) return "invalid";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Asks the platform app to tell the café's devices that a customer moved their order. */
export async function notifyTableMoved(slug: string, token: string): Promise<void> {
  try {
    await fetch(new URL("/api/push/table-moved", publicEnv().NEXT_PUBLIC_PLATFORM_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, token }),
      cache: "no-store",
    });
  } catch {
    /* platform unreachable: the board still updates live */
  }
}

/** Asks the platform app to push a customer's waiter call to the café's devices. */
export async function notifyWaiterCall(slug: string, token: string): Promise<void> {
  try {
    await fetch(new URL("/api/push/waiter-call", publicEnv().NEXT_PUBLIC_PLATFORM_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, token }),
      cache: "no-store",
    });
  } catch {
    /* platform unreachable: the staff still get the in-app notification */
  }
}
