import { z } from "zod";

/* The lucky wheel on the café site (get_wheel / spin_wheel). */

const i18n = z.record(z.string(), z.object({ label: z.string().optional() })).catch({});
const kind = z.enum(["percent", "fixed", "free_item", "points", "nothing"]);

export const wheelSchema = z.union([
  z.object({ enabled: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    slices: z.array(z.object({ label: z.string(), i18n, kind })),
    rules: z.object({
      afterOrder: z.boolean(),
      daily: z.boolean(),
      pointsCost: z.number().nullable(),
      prizeDays: z.number(),
    }),
    signedIn: z.boolean(),
    points: z.number().nullable(),
    can: z.object({ order: z.boolean(), daily: z.boolean(), points: z.boolean() }),
  }),
]);
export type Wheel = z.infer<typeof wheelSchema>;
export type ActiveWheel = Extract<Wheel, { enabled: true }>;

export const spinSchema = z.object({
  slice: z.number(),
  prize: z.object({ label: z.string(), i18n, kind, value: z.coerce.number() }),
  voucherId: z.string().nullable(),
  points: z.number(),
  expiresAt: z.string().nullable(),
});
export type Spin = z.infer<typeof spinSchema>;
export type SpinSource = "order" | "daily" | "points";

/** A label in the visitor's language (the owner's otherwise). */
export const sliceLabel = (
  s: { label: string; i18n: Record<string, { label?: string }> },
  locale: string,
) => s.i18n[locale]?.label?.trim() || s.label;

/**
 * Rotation (degrees, clockwise) that brings the middle of slice `index` under the pointer at the
 * top, after `turns` full turns from `from`.
 */
export function targetRotation(index: number, count: number, from = 0, turns = 6): number {
  const step = 360 / count;
  const stop = (360 - (index + 0.5) * step) % 360;
  const base = from - (from % 360) + turns * 360;
  return base + stop;
}
