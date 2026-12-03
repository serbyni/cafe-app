"use client";

import type { ReactNode } from "react";
import { OccasionEmptyArt, useOccasionGreeting, useOccasionPart } from "./occasion-decor";

/**
 * "Menu coming soon" card content: with the occasion's "empty" part, its illustration above the
 * texts and the greeting below; otherwise the usual icon (`fallback`).
 */
export function OccasionComingSoon({
  fallback,
  color,
  children,
}: {
  fallback: ReactNode;
  color: string;
  children: ReactNode;
}) {
  const decor = useOccasionPart("empty");
  const greeting = useOccasionGreeting();
  if (!decor?.assets.empty)
    return (
      <>
        {fallback}
        {children}
      </>
    );
  return (
    <>
      <OccasionEmptyArt className="mx-auto mb-sm h-28 w-auto" />
      {children}
      {greeting ? (
        <p className="mt-sm text-body-lg font-bold" style={{ color }} dir="auto">
          {greeting}
        </p>
      ) : null}
    </>
  );
}
