"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { callWaiterAction, type CallWaiterResult } from "@/app/tenant/[slug]/actions";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import {
  WAITER_NOTE_MAX,
  WAITER_REASONS,
  type WaiterCall,
  type WaiterReason,
} from "@/lib/orders/waiter";

const REASON_ICON: Record<WaiterReason, string> = {
  question: "help",
  bill: "receipt_long",
  help: "front_hand",
  other: "chat",
};

/**
 * Order page, table order still open: "Call a waiter" with a reason and an optional word.
 * The staff on duty get a notification; when one taps "On my way" the page refreshes live
 * (OrderLive) and a toast says a waiter is coming (sound + vibration).
 */
export function CallWaiter({
  slug,
  token,
  call,
  c,
}: {
  slug: string;
  token: string;
  /** The current call from the server (refreshed live), or null. */
  call: WaiterCall | null;
  c: CafePalette;
}) {
  const t = useTranslations("order.waiter");
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<WaiterReason>("question");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Sent here, until the server's next answer (the prop) replaces it.
  const [sent, setSent] = useState<{ call: WaiterCall; for: WaiterCall | null } | null>(null);
  const [toast, setToast] = useState(false);
  const [pending, start] = useTransition();
  const current = sent && sent.for === call ? sent.call : call;
  const status = current?.status ?? null;

  // "A waiter is coming": only when the call changes to accepted while the page is open.
  const last = useRef(status);
  useEffect(() => {
    const before = last.current;
    last.current = status;
    if (status !== "accepted" || before === "accepted") return;
    const show = setTimeout(() => setToast(true), 0);
    const hide = setTimeout(() => setToast(false), 7000);
    if ("vibrate" in navigator) navigator.vibrate([150, 80, 150]);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [status]);

  const errorText = (r: Extract<CallWaiterResult, { ok: false }>) =>
    r.error === "tooSoon"
      ? t("errors.tooSoon")
      : r.error === "closed"
        ? t("errors.closed")
        : t("errors.generic");

  const send = () =>
    start(async () => {
      setError(null);
      const r = await callWaiterAction(slug, token, reason, note);
      if (r.ok) {
        setSent({ call: r.call, for: call });
        setOpen(false);
        setNote("");
        return;
      }
      if (r.error === "already") {
        setOpen(false);
        router.refresh();
        return;
      }
      setError(errorText(r));
    });

  return (
    <div className="flex flex-col gap-sm">
      {status === "open" ? (
        <p
          role="status"
          className="flex items-center gap-sm rounded-xl p-sm text-body-sm font-semibold"
          style={{ backgroundColor: c.container, color: c.onContainer }}
        >
          <Icon name="room_service" className="text-icon-lg motion-safe:animate-pulse-dot" />
          {t("waiting")}
        </p>
      ) : status === "accepted" ? (
        <p
          role="status"
          className="flex items-center gap-sm rounded-xl p-sm text-body-sm font-semibold"
          style={{ backgroundColor: c.primary, color: c.onPrimary }}
        >
          <Icon name="directions_walk" className="text-icon-lg" />
          {t("coming")}
        </p>
      ) : !open ? (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
          className="flex w-fit items-center gap-xs rounded-full px-md py-sm text-body-sm font-semibold"
          style={{ backgroundColor: c.primary, color: c.onPrimary }}
        >
          <Icon name="room_service" className="text-icon-md" />
          {t("call")}
        </button>
      ) : (
        <form
          aria-labelledby={`${id}-title`}
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex flex-col gap-sm rounded-2xl border border-surface-container-high p-md"
        >
          <p id={`${id}-title`} className="font-semibold text-on-surface">
            {t("title")}
          </p>
          <fieldset className="grid grid-cols-2 gap-xs">
            <legend className="sr-only">{t("title")}</legend>
            {WAITER_REASONS.map((r) => (
              <label
                key={r}
                className="flex cursor-pointer items-center gap-xs rounded-xl border p-sm text-body-sm has-checked:font-semibold"
                style={
                  reason === r
                    ? { borderColor: c.primary, backgroundColor: c.container, color: c.onContainer }
                    : undefined
                }
              >
                <input
                  type="radio"
                  name={`${id}-reason`}
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="sr-only"
                />
                <Icon name={REASON_ICON[r]} className="text-icon-md" />
                {t(`reasons.${r}`)}
              </label>
            ))}
          </fieldset>
          <label className="flex flex-col gap-xs text-body-sm text-on-surface-variant">
            {t("note")}
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={WAITER_NOTE_MAX}
              dir="auto"
              className="rounded-xl border border-surface-container-high bg-transparent px-sm py-sm text-body-md text-on-surface"
            />
          </label>
          {error ? (
            <p role="alert" className="text-body-sm text-error">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-xs">
            <button
              type="submit"
              disabled={pending}
              className="flex items-center gap-xs rounded-full px-md py-sm text-body-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: c.primary, color: c.onPrimary }}
            >
              <Icon name="room_service" className="text-icon-md" />
              {pending ? t("sending") : t("send")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full px-md py-sm text-body-sm font-semibold text-on-surface-variant"
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      )}

      {/* Toast: a waiter accepted the call. */}
      <div
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-0 bottom-lg z-50 flex justify-center px-gutter"
      >
        {toast ? (
          <p
            className="flex items-center gap-sm rounded-full px-lg py-sm font-semibold shadow-card-warm motion-safe:animate-pop"
            style={{ backgroundColor: c.deep, color: c.onDeep }}
          >
            <Icon name="directions_walk" className="text-icon-lg" />
            {t("toast")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
