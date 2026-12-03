import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteFooter, SiteHeader, SuspendedCafe } from "@/components/cafe/site";
import { Wave, WebsiteSections } from "@/components/cafe/website-sections";
import { FloatingCta } from "@/components/home/floating-cta";
import { OccasionBanner } from "@/components/occasions/occasion-decor";
import { Intro } from "@/components/home/intro";
import { Marquee } from "@/components/home/marquee";
import { StoryHero } from "@/components/home/story-hero";
import { applyCafeLocale } from "@/i18n/cafe-locale";
import { cafePalette } from "@/lib/cafes/theme";
import { publicCafes } from "@/lib/data/services/public-cafes";
import { mediaUrl } from "@/lib/media/config";
import { translateMenu } from "@/lib/menu/public";
import {
  SPECIALTIES_MAX,
  defaultWebsite,
  translateWebsite,
  type Website,
} from "@/lib/website/schema";

/** Default page of a café that never published a website, in the visitor's language. */
async function translatedDefault(name: string): Promise<Website> {
  const t = await getTranslations("home");
  const w = defaultWebsite({ name });
  w.hero.title = t("defaultTitle", { name }).slice(0, 80);
  w.hero.subtitle = t("defaultSubtitle");
  w.hero.highlights = [{ icon: "qr_code_scanner", label: t("defaultHighlight") }];
  w.sections = w.sections.map((s) =>
    s.type === "how_it_works"
      ? { ...s, title: t("defaultHowTitle"), text: t("defaultHowText") }
      : s,
  );
  return w;
}

export async function generateMetadata({ params }: PageProps<"/tenant/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cafe = await publicCafes.get(slug);
  const lang = await applyCafeLocale(slug);
  const t = await getTranslations();
  if (!cafe) return { title: t("notFound.metaTitle") };
  if (cafe.status !== "active") return { title: { absolute: cafe.name } };
  const site = cafe.website
    ? translateWebsite(cafe.website, lang)
    : await translatedDefault(cafe.name);
  const description = site.hero.subtitle || t("home.metaDescription", { name: cafe.name });
  return {
    title: { absolute: cafe.name },
    description,
    openGraph: {
      title: cafe.name,
      description,
      ...(site.hero.image ? { images: [{ url: mediaUrl(site.hero.image.path) }] } : {}),
    },
  };
}

/**
 * Café home page (<slug>.<root>/): the website the owner published in the dashboard
 * (Website editor). Never published → a simple default page from the café's details
 * (no opening hours: we don't invent them).
 */
async function CafeHome({ params }: { params: PageProps<"/tenant/[slug]">["params"] }) {
  const { slug } = await params;
  const lang = await applyCafeLocale(slug);
  const cafe = await publicCafes.get(slug);
  if (!cafe) notFound();
  const c = cafePalette(cafe.seed);
  if (cafe.status === "suspended") return <SuspendedCafe name={cafe.name} slug={slug} c={c} />;

  // Owner's texts in the visitor's language (main text where not translated).
  const website = cafe.website
    ? translateWebsite(cafe.website, lang)
    : await translatedDefault(cafe.name);
  const raw = await publicCafes.menu(slug);
  const menu = raw ? translateMenu(raw, lang) : null;
  const featured = (menu?.categories ?? [])
    .flatMap((cat) => cat.items)
    .filter((i) => i.isFeatured)
    .slice(0, SPECIALTIES_MAX);
  // "Today's pour" captions: featured items, else the first items of the menu.
  const pours = featured.length
    ? featured
    : (menu?.categories ?? []).flatMap((cat) => cat.items).slice(0, 3);
  // "Open now" pill in the footer (only when the café has opening hours).
  // Optional extra: a network error here only hides the pill.
  const ordering = cafe.openingHours ? await publicCafes.ordering(slug).catch(() => null) : null;
  const t = await getTranslations("home");
  return (
    <div className="flex min-h-screen flex-col">
      <Intro name={cafe.name} c={c} />
      <SiteHeader name={cafe.name} slug={slug} c={c} />
      <main className="flex-1">
        <OccasionBanner
          closeLabel={(await getTranslations("site"))("closeGreeting")}
          className="mx-gutter mt-xl lg:mx-auto lg:max-w-5xl"
        />
        <StoryHero
          hero={website.hero}
          c={c}
          phone={cafe.phone}
          featured={pours}
          currency={menu?.currency ?? ""}
          openNow={ordering ? ordering.openNow : null}
        />
        <Marquee items={website.hero.highlights} c={c} />
        <WebsiteSections website={website} c={c} menu={menu} />
      </main>
      <Wave color={c.variant} />
      <SiteFooter
        cafe={cafe}
        hours={cafe.openingHours}
        c={c}
        openNow={ordering ? ordering.openNow : undefined}
        flush
      />
      <FloatingCta label={t("viewMenu")} colors={c} />
    </div>
  );
}

export default function CafePage({ params }: PageProps<"/tenant/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <CafeHome params={params} />
    </Suspense>
  );
}
