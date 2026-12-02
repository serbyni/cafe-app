"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { requestSignInCodeAction, verifySignInCodeAction } from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";

const INPUT =
  "rounded-xl border border-surface-container-high bg-transparent px-md py-sm text-body-md text-on-surface focus:outline-none";

/**
 * E-mail sign-in for a café's customers: e-mail → 6-digit code (sent by e-mail) → signed in on
 * this café's site. Used by member promo codes (and later loyalty and the lucky wheel).
 */
export function SignInCode({
  slug,
  c,
  onSignedIn,
}: {
  slug: string;
  c: CafePalette;
  onSignedIn: (email: string) => void;
}) {
  const t = useTranslations("signIn");
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const send = () =>
    start(async () => {
      setError(null);
      const r = await requestSignInCodeAction(slug, email);
      if (!r.ok) {
        setError(t(`errors.${r.error}`));
        return;
      }
      setSentTo(email.trim().toLowerCase());
      setCode("");
    });
  const verify = () =>
    start(async () => {
      setError(null);
      const r = await verifySignInCodeAction(slug, sentTo ?? "", code);
      if (!r.ok) {
        setError(t("errors.code"));
        return;
      }
      onSignedIn(r.email);
    });

  return (
    <div
      className="flex flex-col gap-sm rounded-xl p-md"
      style={{ backgroundColor: c.container, color: c.onContainer }}
    >
      <p className="flex items-center gap-xs font-semibold">
        <Icon name="mail" className="text-icon-md" /> {t("title")}
      </p>
      {sentTo === null ? (
        <>
          <p className="text-caption">{t("intro")}</p>
          <label htmlFor={`${id}-email`} className="sr-only">
            {t("email")}
          </label>
          <div className="flex gap-xs">
            <input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={t("email")}
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && email.trim() && send()}
              className={`${INPUT} min-w-0 flex-1 bg-surface-container-lowest`}
              dir="ltr"
            />
            <button
              type="button"
              disabled={pending || !email.trim()}
              onClick={send}
              className="shrink-0 rounded-xl px-md py-sm text-body-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: c.primary, color: c.onPrimary }}
            >
              {pending ? t("sending") : t("send")}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-caption" dir="auto">
            {t("sent", { email: sentTo })}
          </p>
          <label htmlFor={`${id}-code`} className="sr-only">
            {t("code")}
          </label>
          <div className="flex gap-xs">
            <input
              id={`${id}-code`}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t("code")}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && code.length === 6 && verify()}
              className={`${INPUT} min-w-0 flex-1 bg-surface-container-lowest text-center font-bold tracking-widest tabular-nums`}
              dir="ltr"
            />
            <button
              type="button"
              disabled={pending || code.length !== 6}
              onClick={verify}
              className="shrink-0 rounded-xl px-md py-sm text-body-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: c.primary, color: c.onPrimary }}
            >
              {pending ? t("checking") : t("verify")}
            </button>
          </div>
          <p className="flex flex-wrap gap-md text-caption">
            <button type="button" disabled={pending} onClick={send} className="underline">
              {t("resend")}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setSentTo(null);
                setError(null);
              }}
              className="underline"
            >
              {t("changeEmail")}
            </button>
          </p>
        </>
      )}
      {error ? (
        <p role="alert" className="text-caption font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
