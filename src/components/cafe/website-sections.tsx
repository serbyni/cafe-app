import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { CoffeeFallback } from "@/components/home/coffee-fallback";
import { CoffeeVisual } from "@/components/home/coffee-visual";
import { Magnetic } from "@/components/home/magnetic";
import { SplitWords } from "@/components/home/split-words";
import { TiltCard } from "@/components/home/tilt-card";
import { Icon } from "@/components/ui/icon";
import { isRtl } from "@/i18n/config";
import type { CafePalette } from "@/lib/cafes/theme";
import { mediaUrl } from "@/lib/media/config";
import type { PublicMenuItem } from "@/lib/menu/public";
import { formatPrice } from "@/lib/menu/schema";
import type { Website, WebsiteImage, WebsiteSection } from "@/lib/website/schema";

/*
 * Sections of the café website (published document from the owner's Website editor), with the
 * café home's motion: split headline + 3D coffee hero, a parallax photo band, a "how it works"
 * line that draws itself, a quote that fills in as you scroll, a horizontal gallery, tilting
 * specialty cards. Motion is CSS-first (scroll-driven) and still under reduced motion; café
 * colours are runtime values, so they are inline styles.
 */

type Section<T extends WebsiteSection["type"]> = Extract<WebsiteSection, { type: T }>;

const container = "mx-auto w-full max-w-6xl px-gutter md:px-container-margin-desktop";

function Photo({
  image,
  className,
  priority = false,
}: {
  image: WebsiteImage;
  className: string;
  priority?: boolean;
}) {
  return (
    // Photos are resized on upload (≤1600px WebP) and served from the public media bucket.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={mediaUrl(image.path)}
      alt={image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}

/** Small label above a section title; hidden when the owner's title already says the same. */
function Eyebrow({
  icon,
  children,
  title,
  c,
}: {
  icon: string;
  children: string;
  title: string;
  c: CafePalette;
}) {
  if (children.trim().toLowerCase() === title.trim().toLowerCase()) return null;
  return (
    <p className="flex items-center gap-xs text-label-sm uppercase" style={{ color: c.primary }}>
      <Icon name={icon} className="text-icon-md" />
      {children}
    </p>
  );
}

/** Section heading: eyebrow + big title, rising into view. */
function Heading({
  icon,
  eyebrow,
  title,
  c,
  center = false,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  c: CafePalette;
  center?: boolean;
}) {
  return (
    <div className={`flex reveal flex-col gap-sm ${center ? "items-center text-center" : ""}`}>
      <Eyebrow icon={icon} title={title} c={c}>
        {eyebrow}
      </Eyebrow>
      <h2 className="text-display-lg" style={{ color: c.primary }}>
        {title}
      </h2>
    </div>
  );
}

/** Curved divider in the colour of the section it leads into. */
export function Wave({ color, flip = false }: { color: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`block h-12 w-full md:h-20 ${flip ? "rotate-180" : ""}`}
    >
      <path
        d="M0 40 C 240 90 480 0 720 30 C 960 60 1200 10 1440 40 L1440 80 L0 80 Z"
        fill={color}
      />
    </svg>
  );
}

export async function Hero({
  hero,
  c,
  phone,
  name,
  featured = [],
  currency = "",
}: {
  hero: Website["hero"];
  c: CafePalette;
  phone: string | null;
  name: string;
  featured?: PublicMenuItem[];
  currency?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("home"), getLocale()]);
  const soft: CSSProperties = { backgroundColor: c.container, color: c.onContainer };
  const words = hero.title.split(/\s+/).filter(Boolean).length;
  const after = (n: number) => ({
    animationDelay: `calc(var(--intro-wait) + ${words * 70 + n * 120}ms)`,
  });
  return (
    <section id="hero" className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 -z-10 h-120 w-120 rounded-full opacity-60 blur-3xl motion-safe:animate-drift"
        style={{ backgroundColor: c.container }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-40 -z-10 h-120 w-120 rounded-full opacity-50 blur-3xl motion-safe:animate-drift"
        style={{ backgroundColor: c.variant, animationDelay: "-8s" }}
      />
      <div
        className={`${container} grid min-h-svh grid-cols-1 content-center items-center gap-xl py-xl md:grid-cols-2`}
      >
        <div className="flex flex-col gap-lg">
          {hero.badge ? (
            <p
              className="w-fit rounded-full px-md py-xs text-label-sm uppercase motion-safe:animate-pop"
              style={{ ...soft, animationDelay: "var(--intro-wait)" }}
            >
              {hero.badge}
            </p>
          ) : null}
          <h1 className="text-display-lg md:text-hero" style={{ color: c.primary }}>
            <SplitWords text={hero.title} start={80} />
          </h1>
          {hero.subtitle ? (
            <p className="max-w-card-md text-body-lg text-on-surface-variant">{hero.subtitle}</p>
          ) : null}
          <div className="flex flex-col gap-sm sm:flex-row sm:flex-wrap">
            <span className="flex motion-safe:animate-pop" style={after(0)}>
              <Magnetic className="flex w-full">
                <Link
                  href="/menu"
                  className="inline-flex w-full items-center justify-center gap-xs rounded-full px-xl py-md text-body-lg font-semibold whitespace-nowrap shadow-card-warm transition-transform hover:scale-105"
                  style={{ backgroundColor: c.primary, color: c.onPrimary }}
                >
                  <Icon name="menu_book" className="text-icon-xl" /> {t("viewMenu")}
                </Link>
              </Magnetic>
            </span>
            {phone ? (
              <span className="flex motion-safe:animate-pop" style={after(1)}>
                <a
                  href={`tel:${phone}`}
                  className="inline-flex w-full items-center justify-center gap-xs rounded-full px-xl py-md text-body-lg font-semibold whitespace-nowrap transition-transform hover:scale-105"
                  style={soft}
                >
                  <Icon name="call" className="text-icon-xl" /> {t("callUs")}
                </a>
              </span>
            ) : null}
          </div>
        </div>
        <div className="motion-safe:animate-pop" style={after(0)}>
          <CoffeeVisual
            colors={{
              primary: c.primary,
              onPrimary: c.onPrimary,
              container: c.container,
              surface: c.surface,
              variant: c.variant,
            }}
            card={{
              title: name,
              label: t("sceneMenu"),
              items: featured.slice(0, 4).map((i) => ({
                name: i.name,
                price: formatPrice(i.price, currency),
              })),
            }}
            rtl={isRtl(locale)}
            label={t("sceneAlt")}
          >
            <CoffeeFallback c={c} />
          </CoffeeVisual>
        </div>
      </div>
    </section>
  );
}

/** The owner's hero photo, full width with parallax, under a café-colour veil. */
export function PhotoBand({
  image,
  text,
  c,
}: {
  image: WebsiteImage;
  text: string;
  c: CafePalette;
}) {
  return (
    <section className="relative isolate flex h-96 items-end overflow-hidden md:h-120">
      <Photo image={image} className="absolute inset-0 -z-20 h-full w-full parallax" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage: `linear-gradient(to top, ${c.primary}e6, ${c.primary}33 55%, transparent)`,
        }}
      />
      {text ? (
        <p
          className={`${container} reveal pb-xl text-headline-md md:text-display-lg`}
          style={{ color: c.onPrimary }}
        >
          {text}
        </p>
      ) : null}
    </section>
  );
}

const STEPS = [
  { icon: "qr_code_scanner", key: "Scan" },
  { icon: "restaurant_menu", key: "Choose" },
  { icon: "notifications_active", key: "Enjoy" },
] as const;

export async function HowItWorks({ s, c }: { s: Section<"how_it_works">; c: CafePalette }) {
  const t = await getTranslations("home");
  return (
    <section className={`${container} flex flex-col gap-xl py-section`}>
      <div className="flex flex-col gap-sm">
        <Heading icon="qr_code_2" eyebrow={t("eyebrowHow")} title={s.title} c={c} center />
        {s.text ? (
          <p className="mx-auto max-w-card-md reveal text-center text-body-lg text-on-surface-variant">
            {s.text}
          </p>
        ) : null}
      </div>
      <div className="relative">
        {/* The line that joins the steps draws itself as the section scrolls by. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 40"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-12 hidden h-10 w-full md:block"
        >
          <path
            d="M120 20 C 320 -10 460 50 500 20 C 560 -10 700 50 880 20"
            pathLength={1}
            fill="none"
            stroke={c.primary}
            strokeWidth="3"
            strokeLinecap="round"
            className="draw"
          />
        </svg>
        <ol className="relative grid grid-cols-1 gap-xl md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.icon} className="flex reveal flex-col items-center gap-sm text-center">
              <span
                className="relative flex h-24 w-24 items-center justify-center rounded-full shadow-card-warm"
                style={{ backgroundColor: c.primary, color: c.onPrimary }}
              >
                <Icon name={step.icon} className="text-icon-3xl" />
                <span
                  className="absolute -top-xs -right-xs flex h-8 w-8 items-center justify-center rounded-full text-body-sm font-bold"
                  style={{ backgroundColor: c.container, color: c.onContainer }}
                >
                  {i + 1}
                </span>
              </span>
              <span className="text-headline-md text-on-surface">{t(`step${step.key}Title`)}</span>
              <span className="max-w-card-sm text-body-md text-on-surface-variant">
                {t(`step${step.key}Text`)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export async function Story({ s, c }: { s: Section<"story">; c: CafePalette }) {
  const t = await getTranslations("home");
  return (
    <section style={{ backgroundColor: c.surface }}>
      <div
        className={`${container} grid grid-cols-1 items-center gap-xl py-section md:grid-cols-2`}
      >
        {s.image ? (
          <div className="relative reveal overflow-hidden rounded-3xl shadow-card-warm">
            <Photo image={s.image} className="aspect-video w-full parallax md:aspect-square" />
          </div>
        ) : null}
        <div className={`flex flex-col gap-lg ${s.image ? "" : "md:col-span-2"}`}>
          <Heading icon="auto_stories" eyebrow={t("eyebrowStory")} title={s.title} c={c} />
          <p className="reveal text-body-lg whitespace-pre-line text-on-surface-variant">
            {s.text}
          </p>
          {s.points.length ? (
            <ul className="grid grid-cols-1 gap-sm sm:grid-cols-2">
              {s.points.map((p) => (
                <li key={p.title} className="reveal">
                  <TiltCard className="h-full rounded-2xl bg-surface-container-lowest p-md shadow-sm">
                    <span className="flex items-start gap-sm">
                      <span className="flex" style={{ color: c.primary }}>
                        <Icon name="check_circle" className="text-icon-xl" />
                      </span>
                      <span>
                        <span className="block font-semibold text-on-surface">{p.title}</span>
                        {p.text ? (
                          <span className="block text-body-sm text-on-surface-variant">
                            {p.text}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </TiltCard>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      {s.quote ? (
        <figure className={`${container} pb-section text-center`}>
          <blockquote className="text-headline-md md:text-display-lg" style={{ color: c.primary }}>
            {/* Each word fills with colour as the quote scrolls through. */}“
            {s.quote
              .split(/\s+/)
              .filter(Boolean)
              .map((w, i) => (
                <span key={i} className="ink">
                  {w}{" "}
                </span>
              ))}
            ”
          </blockquote>
          {s.quoteAuthor ? (
            <figcaption className="mt-md reveal text-body-lg font-semibold text-on-surface-variant">
              — {s.quoteAuthor}
            </figcaption>
          ) : null}
        </figure>
      ) : null}
    </section>
  );
}

export async function Gallery({ s, c }: { s: Section<"gallery">; c: CafePalette }) {
  const t = await getTranslations("home");
  return (
    // Wide screens: pinned while vertical scroll slides the photos sideways (gallery-* utilities).
    <section
      className="gallery-pin"
      style={{ "--pin-h": `${120 + s.images.length * 30}vh` } as CSSProperties}
    >
      <div className="gallery-stage flex flex-col gap-lg py-section">
        <div className={container}>
          <Heading icon="photo_library" eyebrow={t("eyebrowGallery")} title={s.title} c={c} />
        </div>
        <ul className="flex gallery-track snap-x snap-mandatory gap-md overflow-x-auto px-gutter pb-sm md:w-max md:px-container-margin-desktop">
          {s.images.map((img) => (
            <li
              key={img.path}
              className="group relative w-4/5 shrink-0 snap-center overflow-hidden rounded-3xl shadow-card-warm md:w-96"
            >
              <Photo
                image={img}
                className="aspect-portrait w-full transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Signature specialties: the café's featured menu items (live from the menu). */
export async function Specialties({
  s,
  c,
  items,
  currency,
}: {
  s: Section<"specialties">;
  c: CafePalette;
  items: PublicMenuItem[];
  currency: string;
}) {
  const t = await getTranslations("home");
  return (
    <section className={`${container} flex flex-col gap-lg py-section`}>
      <Heading icon="stars" eyebrow={t("eyebrowSpecialties")} title={s.title} c={c} />
      {s.text ? <p className="reveal text-body-lg text-on-surface-variant">{s.text}</p> : null}
      <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <li key={i.id} className="reveal">
            <TiltCard
              className={`flex h-full flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-card-warm ${i.isAvailable ? "" : "opacity-70"}`}
            >
              <span className="relative block aspect-square w-full overflow-hidden">
                {i.image ? (
                  <Photo
                    image={{ path: i.image.path, alt: i.image.alt || i.name }}
                    className={`absolute inset-0 h-full w-full ${i.isAvailable ? "" : "grayscale"}`}
                  />
                ) : (
                  <span
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ backgroundColor: c.container, color: c.onContainer }}
                  >
                    <Icon name="restaurant" className="text-icon-3xl" />
                  </span>
                )}
                <span
                  className="absolute end-sm top-sm rounded-full px-sm py-xs font-bold tabular-nums shadow-sm"
                  style={{ backgroundColor: c.primary, color: c.onPrimary }}
                  dir="ltr"
                >
                  {formatPrice(i.price, currency)}
                </span>
              </span>
              <span className="flex flex-1 flex-col gap-xs p-md">
                <span className="text-body-lg font-bold text-on-surface">{i.name}</span>
                {i.description ? (
                  <span className="line-clamp-2 text-body-sm text-on-surface-variant">
                    {i.description}
                  </span>
                ) : null}
                {!i.isAvailable ? (
                  <span className="text-caption font-semibold text-on-surface-variant uppercase">
                    {t("soldOut")}
                  </span>
                ) : null}
              </span>
            </TiltCard>
          </li>
        ))}
      </ul>
      <Link
        href="/menu"
        className="inline-flex w-fit reveal items-center gap-xs self-center rounded-full px-xl py-md text-body-lg font-semibold transition-transform hover:scale-105"
        style={{ backgroundColor: c.container, color: c.onContainer }}
      >
        <Icon name="restaurant_menu" className="text-icon-xl" /> {t("viewFullMenu")}
      </Link>
    </section>
  );
}

/** Enabled sections in the owner's order (specialties only when the menu has featured items). */
export function WebsiteSections({
  website,
  c,
  featured = [],
  currency = "",
}: {
  website: Website;
  c: CafePalette;
  featured?: PublicMenuItem[];
  currency?: string;
}) {
  return website.sections
    .filter((s) => s.enabled && (s.type !== "specialties" || featured.length > 0))
    .map((s) => {
      switch (s.type) {
        case "how_it_works":
          return <HowItWorks key={s.type} s={s} c={c} />;
        case "story":
          return <Story key={s.type} s={s} c={c} />;
        case "gallery":
          return <Gallery key={s.type} s={s} c={c} />;
        case "specialties":
          return <Specialties key={s.type} s={s} c={c} items={featured} currency={currency} />;
      }
    });
}
