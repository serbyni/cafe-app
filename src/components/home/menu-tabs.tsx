"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { OccasionCardBadge } from "@/components/occasions/occasion-decor";

export type MenuTab = {
  key: string;
  label: string;
  rows: {
    id: string;
    name: string;
    description: string;
    price: string;
    tag: string | null;
    soldOut: boolean;
  }[];
};

/**
 * Category tabs of the home menu list (ARIA tabs: arrow keys move between tabs). Rows are
 * rendered by the server; this island only switches the visible panel.
 */
export function MenuTabs({
  tabs,
  colors,
  soldOut,
  label,
}: {
  tabs: MenuTab[];
  colors: { primary: string; onPrimary: string; text: string; muted: string; line: string };
  soldOut: string;
  label: string;
}) {
  const [active, setActive] = useState(0);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    // Arrow keys follow the reading direction (right-to-left pages flip them).
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = (i + (rtl ? -d : d) + tabs.length) % tabs.length;
    setActive(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="flex flex-col gap-lg">
      {tabs.length > 1 ? (
        <div
          role="tablist"
          aria-label={label}
          className="-mx-gutter flex gap-xs overflow-x-auto px-gutter pb-xs md:mx-0 md:px-0"
        >
          {tabs.map((tab, i) => {
            const on = i === active;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="tab"
                type="button"
                id={`${id}-tab-${i}`}
                aria-selected={on}
                aria-controls={`${id}-panel-${i}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => move(e, i)}
                className="shrink-0 rounded-full border-2 px-md py-xs text-body-sm font-semibold whitespace-nowrap transition-colors"
                style={
                  on
                    ? {
                        backgroundColor: colors.primary,
                        color: colors.onPrimary,
                        borderColor: colors.primary,
                      }
                    : { borderColor: colors.line, color: colors.text }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : null}
      {tabs.map((tab, i) => (
        <ul
          key={tab.key}
          role={tabs.length > 1 ? "tabpanel" : undefined}
          id={`${id}-panel-${i}`}
          aria-labelledby={tabs.length > 1 ? `${id}-tab-${i}` : undefined}
          hidden={i !== active}
          className="flex flex-col"
        >
          {tab.rows.map((r, n) => (
            <li
              key={r.id}
              className="relative flex items-start justify-between gap-md border-b py-md motion-safe:animate-word"
              style={{ borderColor: colors.line }}
            >
              {n === 0 ? <OccasionCardBadge className="end-1/3 -top-6 h-14 w-14" /> : null}
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-sm">
                  <span
                    className={`font-display text-headline-md md:text-display-lg ${r.soldOut ? "line-through opacity-60" : ""}`}
                    style={{ color: colors.text }}
                  >
                    {r.name}
                  </span>
                  {r.tag ? (
                    <span
                      className="rounded-full px-sm py-xs text-caption font-semibold"
                      style={{ backgroundColor: colors.primary, color: colors.onPrimary }}
                    >
                      {r.tag}
                    </span>
                  ) : null}
                  {r.soldOut ? (
                    <span
                      className="text-caption font-semibold uppercase"
                      style={{ color: colors.muted }}
                    >
                      {soldOut}
                    </span>
                  ) : null}
                </span>
                {r.description ? (
                  <span
                    className="mt-xs line-clamp-2 block text-body-md"
                    style={{ color: colors.muted }}
                  >
                    {r.description}
                  </span>
                ) : null}
              </span>
              <span
                className="shrink-0 font-display text-headline-md tabular-nums md:text-display-lg"
                style={{ color: colors.text }}
                dir="ltr"
              >
                {r.price}
              </span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
