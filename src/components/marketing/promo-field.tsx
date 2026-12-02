"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { checkPromoAction } from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import type { PromoCheck } from "@/lib/data/services/public-cafes";
import { formatPrice } from "@/lib/menu/schema";
import { SignInCode } from "./sign-in-code";

export type AppliedPromo = { code: string; discount: number };
type Line = { itemId: string; quantity: number; choices: string[] };
type Failure = Extract<PromoCheck, { ok: false }>;

/**
 * "Have a promo code?" in the order sheet. Checks the code for the cart (again whenever the cart
 * changes); member codes ask the customer to sign in with their e-mail first.
 */
export function PromoField({
  slug,
  currency,
  c,
  lines,
  applied,
  onChange,
  rejected,
}: {
  slug: string;
  currency: string;
  c: CafePalette;
  lines: Line[];
  applied: AppliedPromo | null;
  onChange: (p: AppliedPromo | null) => void;
  /** Reason the order was refused with this code (from sending), shown here. */
  rejected: Failure | null;
}) {
  const t = useTranslations("promo");
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const key = JSON.stringify(lines);
  const lastKey = useRef(key);

  const check = (value: string) =>
    start(async () => {
      const r = await checkPromoAction(slug, value, lines);
      if (r.ok) {
        setFailure(null);
        onChange({ code: r.code, discount: r.discount });
      } else {
        setFailure(r);
        onChange(null);
      }
    });

  // The cart changed: the discount may change (percentage, minimum order, free item).
  useEffect(() => {
    if (key === lastKey.current) return;
    lastKey.current = key;
    if (applied && lines.length) check(applied.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const shown = rejected ?? failure;
  const reasonText = (f: Failure) =>
    t(`reasons.${f.reason}`, {
      amount: f.minSubtotal !== undefined ? formatPrice(f.minSubtotal, currency) : "",
    });

  if (applied) {
    return (
      <p
        className="flex items-center gap-sm rounded-xl p-sm font-semibold"
        style={{ backgroundColor: c.container, color: c.onContainer }}
      >
        <Icon name="confirmation_number" className="text-icon-lg" />
        <span className="flex-1" dir="ltr">
          {t("applied", { code: applied.code })}
        </span>
        <span className="tabular-nums" dir="ltr">
          −{formatPrice(applied.discount, currency)}
        </span>
        <button
          type="button"
          onClick={() => {
            onChange(null);
            setCode("");
          }}
          aria-label={t("remove", { code: applied.code })}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest"
        >
          <Icon name="close" className="text-icon-md" />
        </button>
      </p>
    );
  }

  if (!open && !shown) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-fit items-center gap-xs text-body-sm font-semibold underline"
        style={{ color: c.primary }}
      >
        <Icon name="confirmation_number" className="text-icon-md" /> {t("have")}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={`${id}-code`} className="text-body-sm text-on-surface-variant">
        {t("label")}
      </label>
      <div className="flex gap-xs">
        <input
          id={`${id}-code`}
          value={code}
          maxLength={20}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && code.length >= 3 && check(code)}
          className="min-w-0 flex-1 rounded-xl border border-surface-container-high bg-transparent px-md py-sm font-semibold tracking-wider text-on-surface uppercase focus:outline-none"
          dir="ltr"
        />
        <button
          type="button"
          disabled={pending || code.length < 3}
          onClick={() => check(code)}
          className="flex shrink-0 items-center gap-xs rounded-xl px-md py-sm text-body-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: c.primary, color: c.onPrimary }}
        >
          {pending ? <Icon name="progress_activity" className="animate-spin text-icon-md" /> : null}
          {t("apply")}
        </button>
      </div>
      {shown ? (
        <p role="alert" className="text-caption font-semibold text-error">
          {reasonText(shown)}
        </p>
      ) : null}
      {shown?.reason === "sign_in" ? (
        <SignInCode slug={slug} c={c} onSignedIn={() => check(code)} />
      ) : null}
    </div>
  );
}
