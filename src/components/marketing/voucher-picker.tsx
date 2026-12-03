"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { checkVoucherAction } from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import { localName, type Voucher } from "@/lib/marketing/rewards";
import { formatPrice } from "@/lib/menu/schema";

export type AppliedVoucher = { id: string; name: string; discount: number };
type Line = { itemId: string; quantity: number; choices: string[] };

/**
 * The signed-in customer's rewards in the order sheet: pick one (or none). Checked for the cart,
 * again when the cart changes. A reward and a promo code don't add up: one discount per order.
 */
export function VoucherPicker({
  slug,
  currency,
  c,
  vouchers,
  lines,
  applied,
  onChange,
  rejected,
}: {
  slug: string;
  currency: string;
  c: CafePalette;
  vouchers: Voucher[];
  lines: Line[];
  applied: AppliedVoucher | null;
  onChange: (v: AppliedVoucher | null) => void;
  /** Why the order was refused with the chosen reward (from sending). */
  rejected: "not_found" | "item_missing" | null;
}) {
  const t = useTranslations("rewards");
  const locale = useLocale();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState<"not_found" | "item_missing" | null>(null);
  const key = JSON.stringify(lines);
  const lastKey = useRef(key);

  const pick = (v: Voucher | null) =>
    start(async () => {
      setReason(null);
      if (!v) {
        onChange(null);
        return;
      }
      const r = await checkVoucherAction(slug, v.id, lines);
      if (r.ok) onChange({ id: v.id, name: localName(v, locale), discount: r.discount });
      else {
        setReason(r.reason);
        onChange(null);
      }
    });

  useEffect(() => {
    if (key === lastKey.current) return;
    lastKey.current = key;
    const v = applied && vouchers.find((x) => x.id === applied.id);
    if (v && lines.length) pick(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const shown = rejected ?? reason;
  return (
    <fieldset className="flex flex-col gap-xs" disabled={pending}>
      <legend className="mb-xs flex items-center gap-xs text-body-sm font-semibold">
        <Icon name="redeem" className="text-icon-md" /> {t("cart.title")}
        {pending ? <Icon name="progress_activity" className="animate-spin text-icon-sm" /> : null}
      </legend>
      <div className="flex flex-wrap gap-xs">
        <label
          className="cursor-pointer rounded-full border px-md py-xs text-body-sm font-semibold"
          style={
            !applied
              ? { backgroundColor: c.container, color: c.onContainer, borderColor: c.container }
              : undefined
          }
        >
          <input
            type="radio"
            name="voucher"
            checked={!applied}
            onChange={() => pick(null)}
            className="sr-only"
          />
          {t("cart.none")}
        </label>
        {vouchers.map((v) => {
          const on = applied?.id === v.id;
          return (
            <label
              key={v.id}
              className="flex cursor-pointer items-center gap-xs rounded-full border px-md py-xs text-body-sm font-semibold"
              style={
                on
                  ? { backgroundColor: c.primary, color: c.onPrimary, borderColor: c.primary }
                  : undefined
              }
            >
              <input
                type="radio"
                name="voucher"
                checked={on}
                onChange={() => pick(v)}
                className="sr-only"
              />
              <span dir="auto">{localName(v, locale)}</span>
              {on ? (
                <span className="tabular-nums" dir="ltr">
                  −{formatPrice(applied.discount, currency)}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
      {shown ? (
        <p role="alert" className="text-caption font-semibold text-error">
          {t(`cart.reasons.${shown}`)}
        </p>
      ) : null}
    </fieldset>
  );
}
