"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  leaveProgramAction,
  myRewardsAction,
  redeemRewardAction,
  signOutCustomerAction,
} from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import { localName, nextReward, type MyRewards } from "@/lib/marketing/rewards";
import { formatPrice } from "@/lib/menu/schema";
import { SignInCode } from "./sign-in-code";

/**
 * "My points" in the café site header: sign in with an e-mailed code, see points, progress to the
 * next reward, swap points for rewards (they become vouchers for the order sheet), history.
 */
export function RewardsSheet({
  slug,
  currency,
  c,
}: {
  slug: string;
  currency: string;
  c: CafePalette;
}) {
  const t = useTranslations("rewards");
  const locale = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MyRewards | null | undefined>(undefined);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [pending, start] = useTransition();
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-TN" : locale);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const load = () =>
    start(async () => {
      setData(await myRewardsAction(slug));
    });
  const show = () => {
    setMessage(null);
    setConfirmLeave(false);
    setOpen(true);
    load();
  };
  const redeem = (id: string) =>
    start(async () => {
      setMessage(null);
      const r = await redeemRewardAction(slug, id);
      if (!r.ok) {
        setMessage({ ok: false, text: r.error === "notEnough" ? t("notEnough") : t("error") });
        return;
      }
      setData(r.rewards);
      setMessage({ ok: true, text: t("got") });
    });

  const loyalty = data?.loyalty ?? null;
  const next = loyalty ? nextReward(loyalty.points, loyalty.rewards) : null;
  const offer = (x: {
    kind: string;
    value: number;
    maxDiscount: number | null;
    itemName: string | null;
  }) =>
    x.kind === "percent"
      ? x.maxDiscount
        ? `−${x.value}% (max ${formatPrice(x.maxDiscount, currency)})`
        : `−${x.value}%`
      : x.kind === "fixed"
        ? `−${formatPrice(x.value, currency)}`
        : (x.itemName ?? "");

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex shrink-0 items-center gap-xs rounded-full border px-sm py-sm text-body-sm font-semibold"
        style={{ borderColor: c.primary, color: c.primary }}
      >
        <Icon name="loyalty" className="text-icon-md" />
        <span className="hidden sm:inline">{t("button")}</span>
        <span className="sr-only sm:hidden">{t("button")}</span>
      </button>
      <dialog
        ref={ref}
        aria-label={t("title")}
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="mx-auto mt-auto mb-0 w-full max-w-card-md overflow-hidden rounded-t-3xl bg-surface-container-lowest p-0 text-on-surface shadow-card-warm backdrop:bg-inverse-surface/50 sm:mb-auto sm:rounded-3xl"
      >
        <div className="flex max-h-screen flex-col overflow-y-auto">
          <div className="flex items-center justify-between gap-sm p-lg pb-sm">
            <h2 className="flex items-center gap-sm text-headline-md" style={{ color: c.primary }}>
              <Icon name="loyalty" className="text-icon-xl" /> {t("title")}
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-container"
            >
              <Icon name="close" className="text-icon-lg" />
            </button>
          </div>
          <div className="flex flex-col gap-md px-lg pb-lg">
            {data === undefined ? (
              <p className="flex items-center gap-xs text-on-surface-variant">
                <Icon name="progress_activity" className="animate-spin text-icon-md" />{" "}
                {t("loading")}
              </p>
            ) : data === null ? (
              <>
                <p className="font-semibold">{t("joinTitle")}</p>
                <p className="text-body-sm text-on-surface-variant">{t("joinBody")}</p>
                <SignInCode slug={slug} c={c} onSignedIn={load} />
              </>
            ) : (
              <>
                {loyalty ? (
                  <div
                    className="flex flex-col gap-xs rounded-2xl p-md"
                    style={{ backgroundColor: c.primary, color: c.onPrimary }}
                  >
                    <p className="text-display-lg tabular-nums">
                      {t("points", { points: loyalty.points })}
                    </p>
                    {next ? (
                      <>
                        <p className="text-body-sm">
                          {t("toNext", {
                            missing: next.costPoints - loyalty.points,
                            reward: localName(next, locale),
                          })}
                        </p>
                        <span className="h-2 overflow-hidden rounded-full bg-surface-container-lowest/30">
                          <span
                            className="block h-full rounded-full bg-surface-container-lowest motion-safe:transition-all"
                            style={{
                              width: `${Math.round((loyalty.points / next.costPoints) * 100)}%`,
                            }}
                          />
                        </span>
                      </>
                    ) : loyalty.rewards.length ? (
                      <p className="text-body-sm">{t("allUnlocked")}</p>
                    ) : null}
                    <p className="text-caption opacity-80">
                      {t("perUnit", { perUnit: n.format(loyalty.pointsPerUnit), currency })}
                    </p>
                  </div>
                ) : null}

                {message ? (
                  <p
                    role="status"
                    className={`rounded-xl p-sm text-body-sm font-semibold ${message.ok ? "bg-success-container text-success" : "bg-error-container text-on-error-container"}`}
                  >
                    {message.text}
                  </p>
                ) : null}

                {data.vouchers.length ? (
                  <section className="flex flex-col gap-xs">
                    <h3 className="font-semibold">{t("vouchersTitle")}</h3>
                    <ul className="flex flex-col gap-xs">
                      {data.vouchers.map((v) => (
                        <li
                          key={v.id}
                          className="flex items-center gap-sm rounded-xl border-2 border-dashed p-sm"
                          style={{ borderColor: c.primary }}
                        >
                          <Icon name="redeem" className="text-icon-lg" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold" dir="auto">
                              {localName(v, locale)}
                            </span>
                            <span className="block text-caption text-on-surface-variant">
                              {offer(v)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-caption text-on-surface-variant">{t("voucherHint")}</p>
                  </section>
                ) : null}

                {loyalty ? (
                  <section className="flex flex-col gap-xs">
                    <h3 className="font-semibold">{t("rewardsTitle")}</h3>
                    {loyalty.rewards.length === 0 ? (
                      <p className="text-body-sm text-on-surface-variant">{t("noRewards")}</p>
                    ) : (
                      <ul className="flex flex-col divide-y divide-surface-container-high">
                        {loyalty.rewards.map((r) => {
                          const afford = loyalty.points >= r.costPoints;
                          return (
                            <li key={r.id} className="flex items-center gap-sm py-sm">
                              <span className="min-w-0 flex-1">
                                <span className="block font-semibold" dir="auto">
                                  {localName(r, locale)}
                                </span>
                                <span className="block text-caption text-on-surface-variant">
                                  {t("points", { points: r.costPoints })} · {offer(r)}
                                </span>
                              </span>
                              <button
                                type="button"
                                disabled={pending || !afford}
                                onClick={() => redeem(r.id)}
                                aria-label={t("getFor", {
                                  name: localName(r, locale),
                                  points: r.costPoints,
                                })}
                                className="shrink-0 rounded-full px-md py-xs text-body-sm font-semibold disabled:opacity-40"
                                style={{ backgroundColor: c.primary, color: c.onPrimary }}
                              >
                                {t("get")}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                ) : null}

                {loyalty && loyalty.history.length ? (
                  <details className="rounded-xl bg-surface-container-low p-sm">
                    <summary className="cursor-pointer text-body-sm font-semibold">
                      {t("historyTitle")}
                    </summary>
                    <ul className="mt-xs flex flex-col gap-xs text-body-sm">
                      {loyalty.history.map((h, i) => (
                        <li key={i} className="flex justify-between gap-sm">
                          <span>
                            {t(`reasons.${h.reason}`)} ·{" "}
                            <span className="text-on-surface-variant">
                              {new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale, {
                                dateStyle: "medium",
                              }).format(new Date(h.at))}
                            </span>
                          </span>
                          <span
                            className={`font-semibold tabular-nums ${h.delta > 0 ? "text-success" : "text-on-surface-variant"}`}
                            dir="ltr"
                          >
                            {h.delta > 0 ? "+" : ""}
                            {n.format(h.delta)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-sm border-t border-surface-container-high pt-sm text-caption text-on-surface-variant">
                  <span dir="auto">{t("signedInAs", { email: data.email })}</span>
                  <span className="flex gap-md">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          await signOutCustomerAction();
                          setData(null);
                        })
                      }
                      className="underline"
                    >
                      {t("signOut")}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setConfirmLeave(true)}
                      className="text-error underline"
                    >
                      {t("leave")}
                    </button>
                  </span>
                </div>
                {confirmLeave ? (
                  <div className="flex flex-col gap-sm rounded-xl bg-error-container p-sm text-body-sm text-on-error-container">
                    <p>{t("leaveConfirm")}</p>
                    <span className="flex gap-sm">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            await leaveProgramAction(slug);
                            setConfirmLeave(false);
                            setData(null);
                          })
                        }
                        className="rounded-full bg-error px-md py-xs font-semibold text-on-error"
                      >
                        {t("leaveYes")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmLeave(false)}
                        className="rounded-full px-md py-xs font-semibold"
                      >
                        {t("close")}
                      </button>
                    </span>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
