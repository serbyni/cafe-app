"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { spinAction, wheelAction } from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import {
  sliceLabel,
  targetRotation,
  type ActiveWheel,
  type Spin,
  type SpinSource,
  type Wheel,
} from "@/lib/marketing/wheel";
import { SignInCode } from "./sign-in-code";

const SPIN_MS = 4200;

/** The wheel in SVG (café colours, labels along the radius). */
function WheelFace({ labels, c }: { labels: string[]; c: CafePalette }) {
  const n = Math.max(labels.length, 1);
  const r = 100;
  const step = (2 * Math.PI) / n;
  const pt = (a: number) => [r + r * Math.sin(a), r - r * Math.cos(a)];
  const fills: [string, string][] = [
    [c.primary, c.onPrimary],
    [c.container, c.onContainer],
    [c.variant, c.onVariant],
  ];
  return (
    <svg viewBox="-4 -4 208 208" className="h-full w-full" aria-hidden="true">
      <circle cx={r} cy={r} r={r + 3} fill={c.primary} />
      {labels.map((label, i) => {
        // Neighbours never share a colour (the last slice touches the first).
        const k = n % 2 === 0 ? i % 2 : n % 3 === 1 && i === n - 1 ? 1 : i % 3;
        const [fill, ink] = fills[k];
        const [x0, y0] = pt(i * step);
        const [x1, y1] = pt((i + 1) * step);
        const mid = ((i + 0.5) * step * 180) / Math.PI;
        const flip = mid > 180;
        return (
          <g key={i}>
            <path
              d={`M${r} ${r} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
              fill={fill}
              stroke={c.onPrimary}
              strokeWidth="0.75"
            />
            {/* Labels on the left half are turned so they never read upside down. */}
            <text
              transform={`rotate(${flip ? mid + 90 : mid - 90} ${r} ${r})`}
              x={flip ? 10 : 2 * r - 10}
              y={r}
              dy="0.35em"
              textAnchor={flip ? "start" : "end"}
              fontSize={n > 8 ? 8 : 10}
              fontWeight={700}
              fill={ink}
            >
              {label.length > 14 ? `${label.slice(0, 13)}…` : label}
            </text>
          </g>
        );
      })}
      <circle cx={r} cy={r} r={15} fill={c.onPrimary} stroke={c.primary} strokeWidth="4" />
    </svg>
  );
}

/**
 * The lucky wheel: a button (header, or "Spin the wheel!" on a served order) that opens a sheet
 * with the wheel. Sign-in first; the prize is drawn by the database, the wheel then stops on it.
 */
export function WheelSheet({
  slug,
  c,
  orderToken = null,
  variant = "header",
}: {
  slug: string;
  c: CafePalette;
  /** The order this after-order spin is for. */
  orderToken?: string | null;
  variant?: "header" | "order";
}) {
  const t = useTranslations("wheel");
  const locale = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [wheel, setWheel] = useState<Wheel | null>(null);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Spin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const spun = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    // After a spin, refresh the page (the order's "Spin the wheel!" button goes away).
    if (!open && spun.current) {
      spun.current = false;
      router.refresh();
    }
  }, [open, router]);

  const load = () =>
    start(async () => {
      setWheel(await wheelAction(slug, orderToken));
    });
  const show = () => {
    setResult(null);
    setError(null);
    setOpen(true);
    load();
  };

  const spin = (w: ActiveWheel, source: SpinSource) =>
    start(async () => {
      setError(null);
      setResult(null);
      const r = await spinAction(slug, source, orderToken);
      if (!r.ok) {
        setError(
          r.error === "used" ? t("used") : r.error === "not_enough" ? t("notEnough") : t("error"),
        );
        load();
        return;
      }
      spun.current = true;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setAngle((a) => targetRotation(r.spin.slice, w.slices.length, a));
      setSpinning(!reduce);
      window.setTimeout(
        () => {
          setSpinning(false);
          setResult(r.spin);
          wheelAction(slug, orderToken).then(setWheel);
        },
        reduce ? 0 : SPIN_MS,
      );
    });

  const w = wheel && wheel.enabled ? wheel : null;
  const prizeName = result ? sliceLabel(result.prize, locale) : "";

  return (
    <>
      {variant === "header" ? (
        <button
          type="button"
          onClick={show}
          aria-label={t("button")}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
          style={{ borderColor: c.primary, color: c.primary }}
        >
          <Icon name="casino" className="text-icon-md" />
        </button>
      ) : (
        <button
          type="button"
          onClick={show}
          className="flex w-full items-center justify-center gap-sm rounded-2xl p-md text-body-lg font-bold shadow-card-warm motion-safe:animate-pulse"
          style={{ backgroundColor: c.primary, color: c.onPrimary }}
        >
          <Icon name="casino" className="text-icon-xl" /> {t("orderButton")}
        </button>
      )}
      <dialog
        ref={ref}
        aria-label={t("title")}
        onCancel={(e) => {
          e.preventDefault();
          if (!spinning) setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !spinning) setOpen(false);
        }}
        className="mx-auto mt-auto mb-0 w-full max-w-card-md overflow-hidden rounded-t-3xl bg-surface-container-lowest p-0 text-on-surface shadow-card-warm backdrop:bg-inverse-surface/50 sm:mb-auto sm:rounded-3xl"
      >
        <div className="flex max-h-screen flex-col overflow-y-auto">
          <div className="flex items-center justify-between gap-sm p-lg pb-sm">
            <h2 className="flex items-center gap-sm text-headline-md" style={{ color: c.primary }}>
              <Icon name="casino" className="text-icon-xl" /> {t("title")}
            </h2>
            <button
              type="button"
              disabled={spinning}
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-container disabled:opacity-40"
            >
              <Icon name="close" className="text-icon-lg" />
            </button>
          </div>
          <div className="flex flex-col items-center gap-md px-lg pb-lg">
            {wheel === null ? (
              <p className="flex items-center gap-xs text-on-surface-variant">
                <Icon name="progress_activity" className="animate-spin text-icon-md" />{" "}
                {t("loading")}
              </p>
            ) : !w ? (
              <p className="text-on-surface-variant">{t("none")}</p>
            ) : (
              <>
                <div className="relative aspect-square w-72 max-w-full">
                  <span
                    aria-label={t("pointer")}
                    className="absolute start-1/2 -top-xs z-10 -translate-x-1/2 rtl:translate-x-1/2"
                    style={{ color: c.onSurface }}
                  >
                    <Icon name="arrow_drop_down" className="text-icon-3xl" />
                  </span>
                  <div
                    className="h-full w-full"
                    style={{
                      transform: `rotate(${angle}deg)`,
                      transition: spinning
                        ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.8, 0.12, 1)`
                        : "none",
                    }}
                  >
                    <WheelFace labels={w.slices.map((s) => sliceLabel(s, locale))} c={c} />
                  </div>
                </div>

                <div aria-live="polite" className="w-full text-center">
                  {spinning ? (
                    <p className="font-semibold">{t("spinning")}</p>
                  ) : result ? (
                    result.prize.kind === "nothing" ? (
                      <p className="font-semibold">{t("lost")}</p>
                    ) : (
                      <div
                        className="flex flex-col gap-xs rounded-2xl p-md motion-safe:animate-pop"
                        style={{ backgroundColor: c.container, color: c.onContainer }}
                      >
                        <p className="text-headline-md">🎉 {t("won", { prize: prizeName })}</p>
                        <p className="text-body-sm">
                          {result.points
                            ? t("wonPoints", { points: result.points })
                            : t("wonVoucher", { days: w.rules.prizeDays })}
                        </p>
                      </div>
                    )
                  ) : null}
                  {error ? (
                    <p role="alert" className="text-body-sm font-semibold text-error">
                      {error}
                    </p>
                  ) : null}
                </div>

                {!w.signedIn ? (
                  <div className="w-full">
                    <p className="mb-xs text-body-sm text-on-surface-variant">{t("signInFirst")}</p>
                    <SignInCode slug={slug} c={c} onSignedIn={load} />
                  </div>
                ) : (
                  <div className="flex w-full flex-col gap-xs">
                    {(
                      [
                        ["order", w.can.order, t("spinOrder")],
                        ["daily", w.can.daily, t("spinDaily")],
                        [
                          "points",
                          w.can.points,
                          t("spinPoints", { points: w.rules.pointsCost ?? 0 }),
                        ],
                      ] as const
                    )
                      .filter(([, can]) => can)
                      .map(([source, , label]) => (
                        <button
                          key={source}
                          type="button"
                          disabled={pending || spinning}
                          onClick={() => spin(w, source)}
                          className="flex h-12 items-center justify-center gap-xs rounded-full font-bold disabled:opacity-60"
                          style={{ backgroundColor: c.primary, color: c.onPrimary }}
                        >
                          <Icon name="casino" className="text-icon-lg" /> {label}
                        </button>
                      ))}
                    {!w.can.order && !w.can.daily && !w.can.points && !spinning ? (
                      <p className="text-center text-body-sm text-on-surface-variant">
                        {t("none")}
                      </p>
                    ) : null}
                  </div>
                )}

                <ul className="flex w-full flex-col gap-xs text-caption text-on-surface-variant">
                  {w.rules.afterOrder ? <li>• {t("rules.afterOrder")}</li> : null}
                  {w.rules.daily ? <li>• {t("rules.daily")}</li> : null}
                  {w.rules.pointsCost ? (
                    <li>• {t("rules.points", { points: w.rules.pointsCost })}</li>
                  ) : null}
                </ul>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
