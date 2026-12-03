import { z } from "zod";

/** Why the customer calls a waiter (same values as the database). */
export const WAITER_REASONS = ["question", "bill", "help", "other"] as const;
export type WaiterReason = (typeof WAITER_REASONS)[number];
export const WAITER_NOTE_MAX = 140;

/** The customer's current call: open (waiting) or accepted (a waiter is coming). */
export const waiterCallSchema = z.object({
  status: z.enum(["open", "accepted"]),
  reason: z.enum(WAITER_REASONS),
  createdAt: z.string(),
  acceptedAt: z.string().nullable(),
});
export type WaiterCall = z.infer<typeof waiterCallSchema>;
