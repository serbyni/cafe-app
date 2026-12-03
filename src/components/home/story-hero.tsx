import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import type { PublicMenuItem } from "@/lib/menu/public";
import { formatPrice } from "@/lib/menu/schema";
import type { Website } from "@/lib/website/schema";
import { AccentWords } from "./accent-words";
import { CoffeeFallback } from "./coffee-fallback";
import { CoffeeVisual } from "./coffee-visual";
import { Magnetic } from "./magnetic";
import {
  OccasionButtonIcon,
  OccasionCardBadge,
  OccasionWiggle,
} from "@/components/occasions/occasion-decor";

const SECTION_ID = "story-hero";
const container = "mx-auto w-full max-w-6xl px-gutter md:px-container-margin-desktop";

/**
 * Kiln-style hero: the cup stays pinned (sticky stage) while the captions scroll past it — first
 * the café's headline and buttons, then up to 3 featured items ("Today's pour"). The live 3D
 * camera follows this scroll (side view → top view of the latte art → side view). On phones the
 * cup fills the screen behind the text, under a veil in the café's surface colour.
 */
export async function StoryHero({
  hero,
  c,
  phone,
  featured,
  currency,
  openNow,
}: {
  hero: Website["hero"];
  c: CafePalette;
  phone: string | null;
  featured: PublicMenuItem[];
  currency: string;
  /** Open right now (null: no opening hours). */
  openNow: boolean | null;
}) {
  const t = await getTranslations("home");
  const pours = featured.slice(0, 3);
  const words = hero.title.split(/\s+/).filter(Boolean).length;
  const after = (n: number) => ({
    animationDelay: `calc(var(--intro-wait) + ${words * 70 + n * 120}ms)`,
  });
  const soft: CSSProperties = { backgroundColor: c.container, color: c.onContainer };
  // Phones: text over the cup — a veil of the café's surface colour from the bottom.
  const veil = {
    "--veil": `linear-gradient(to top, ${c.surface} 55%, ${c.surface}cc 75%, transparent)`,
  } as CSSProperties;

  return (
    <section
      id={SECTION_ID}
      className="relative"
      style={{ height: `${(1 + pours.length) * 100}svh` }}
    >
      {/* Pinned stage: background glow + the cup. */}
      <div
        className="sticky top-0 h-svh overflow-hidden"
        style={{
          backgroundImage: `radial-gradient(ellipse at 70% 40%, ${c.container}, ${c.surface} 70%)`,
        }}
      >
        <CoffeeVisual
          sectionId={SECTION_ID}
          label={t("sceneAlt")}
          colors={{
            primary: c.primary,
            onPrimary: c.onPrimary,
            container: c.container,
            surface: c.surface,
            variant: c.variant,
            deep: c.deep,
          }}
          className="absolute inset-x-0 top-12 aspect-square motion-safe:animate-pop md:inset-x-auto md:end-0 md:top-1/2 md:w-1/2 md:-translate-y-1/2"
        >
          <CoffeeFallback c={c} />
        </CoffeeVisual>
      </div>

      {/* Captions scroll over the stage, one screen each. */}
      <div className="relative stage-overlap">
        <div id="hero" className="flex min-h-svh items-end md:items-center">
          <div className={container}>
            <div
              className="-mx-gutter flex flex-col gap-md caption-veil px-gutter pt-section pb-xl md:mx-0 md:max-w-card-md md:bg-none md:px-0 md:pt-0 md:pb-0"
              style={veil}
            >
              {hero.badge ? (
                <p
                  className="w-fit rounded-full px-md py-xs text-label-sm uppercase motion-safe:animate-pop"
                  style={{ ...soft, animationDelay: "var(--intro-wait)" }}
                >
                  {hero.badge}
                </p>
              ) : null}
              <h1
                dir="auto"
                className="font-display text-display-lg md:text-hero"
                style={{ color: c.onSurface }}
              >
                <AccentWords text={hero.title} accent={c.primary} rise start={80} />
              </h1>
              {hero.subtitle ? (
                <p className="max-w-card-md text-body-lg text-on-surface-variant" dir="auto">
                  {hero.subtitle}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-md">
                <span className="flex motion-safe:animate-pop" style={after(0)}>
                  <Magnetic className="flex">
                    <OccasionWiggle className="flex">
                      <Link
                        href="/menu"
                        className="inline-flex items-center justify-center gap-xs rounded-2xl px-xl py-md text-body-lg font-semibold whitespace-nowrap shadow-card-warm transition-transform hover:scale-105"
                        style={{ backgroundColor: c.deep, color: c.onDeep }}
                      >
                        <Icon name="menu_book" className="text-icon-xl" /> {t("viewMenu")}
                        <OccasionButtonIcon className="h-6 w-6" />
                      </Link>
                    </OccasionWiggle>
                  </Magnetic>
                </span>
                {phone ? (
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-xs border-b-2 pb-xs text-body-lg font-semibold motion-safe:animate-pop"
                    style={{ ...after(1), borderColor: c.primary, color: c.onSurface }}
                  >
                    <Icon name="call" className="text-icon-lg" /> {t("callUs")}
                  </a>
                ) : null}
              </div>
              {openNow !== null ? (
                <p className="flex items-center gap-xs text-body-sm text-on-surface-variant">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${openNow ? "bg-success motion-safe:animate-pulse-dot" : "bg-outline"}`}
                  />
                  {openNow ? t("openNow") : t("closedNow")}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {pours.map((item) => (
          <div key={item.id} className="flex min-h-svh items-end md:items-center">
            <div className={container}>
              <div
                className="relative -mx-gutter flex reveal flex-col gap-sm caption-veil px-gutter pt-section pb-xl md:mx-0 md:max-w-card-sm md:bg-none md:px-0 md:pt-0 md:pb-0"
                style={veil}
              >
                <OccasionCardBadge className="end-gutter top-lg h-16 w-16 md:-end-4 md:-top-10" />
                <p className="text-label-sm tracking-widest uppercase" style={{ color: c.primary }}>
                  {t("todayPour")}
                </p>
                <h2
                  dir="auto"
                  className="font-display text-display-lg"
                  style={{ color: c.onSurface }}
                >
                  {item.name}
                </h2>
                {item.description ? (
                  <p className="max-w-card-sm text-body-lg text-on-surface-variant">
                    {item.description}
                  </p>
                ) : null}
                <p
                  className="w-fit rounded-full px-md py-xs font-bold tabular-nums"
                  style={{ backgroundColor: c.deep, color: c.onDeep }}
                  dir="ltr"
                >
                  {formatPrice(item.price, currency)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
