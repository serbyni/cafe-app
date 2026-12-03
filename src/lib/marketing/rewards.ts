import { z } from "zod";

/* The signed-in customer's account on a café site (get_my_rewards). */

const num = z.coerce.number();
const numOrNull = z
  .union([z.number(), z.string()])
  .nullable()
  .transform((v) => (v === null ? null : Number(v)));
const i18n = z.record(z.string(), z.object({ name: z.string().optional() })).catch({});
const kind = z.enum(["percent", "fixed", "free_item"]);

export const rewardSchema = z.object({
  id: z.string(),
  name: z.string(),
  i18n,
  costPoints: num,
  kind,
  value: num,
  maxDiscount: numOrNull,
  itemName: z.string().nullable(),
});
export type CustomerReward = z.infer<typeof rewardSchema>;

export const voucherSchema = z.object({
  id: z.string(),
  name: z.string(),
  i18n,
  kind,
  value: num,
  maxDiscount: numOrNull,
  itemId: z.string().nullable(),
  itemName: z.string().nullable(),
  source: z.enum(["loyalty", "wheel"]),
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Voucher = z.infer<typeof voucherSchema>;

export const myRewardsSchema = z.object({
  email: z.string(),
  loyalty: z
    .object({
      points: num,
      lifetime: num,
      pointsPerUnit: num,
      rewards: z.array(rewardSchema),
      history: z.array(
        z.object({
          delta: num,
          reason: z.enum(["order", "welcome", "redeem", "adjust", "refund"]),
          at: z.string(),
        }),
      ),
    })
    .nullable(),
  vouchers: z.array(voucherSchema),
});
export type MyRewards = z.infer<typeof myRewardsSchema>;

/** A reward / voucher name in the visitor's language (the owner's name otherwise). */
export const localName = (
  x: { name: string; i18n: Record<string, { name?: string }> },
  locale: string,
) => x.i18n[locale]?.name?.trim() || x.name;

/** Points a customer earns for an amount paid (same rounding as SQL: down to a whole point). */
export const pointsFor = (amount: number, perUnit: number) => Math.floor(amount * perUnit + 1e-9);

/** The cheapest reward the customer can't afford yet (for "N points to go"). */
export function nextReward(points: number, rewards: CustomerReward[]): CustomerReward | null {
  return (
    rewards.filter((r) => r.costPoints > points).sort((a, b) => a.costPoints - b.costPoints)[0] ??
    null
  );
}
