import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteFooter, SiteHeader, SuspendedCafe } from "@/components/cafe/site";
import { Hero, PhotoBand, Wave, WebsiteSections } from "@/components/cafe/website-sections";
import { FloatingCta } from "@/components/home/floating-cta";
import { Intro } from "@/components/home/intro";
import { Marquee } from "@/components/home/marquee";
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
  // Items on the 3D menu card: featured ones, else the first items of the menu.
  const sceneItems = featured.length
    ? featured
    : (menu?.categories ?? []).flatMap((cat) => cat.items).slice(0, 4);
  // "Open now" pill in the footer (only when the café has opening hours).
  // Optional extra: a network error here only hides the pill.
  const ordering = cafe.openingHours ? await publicCafes.ordering(slug).catch(() => null) : null;
  const t = await getTranslations("home");
  return (
    <div className="flex min-h-screen flex-col">
      <Intro name={cafe.name} c={c} />
      <SiteHeader name={cafe.name} slug={slug} c={c} />
      <main className="flex-1">
        <Hero
          hero={website.hero}
          c={c}
          phone={cafe.phone}
          name={cafe.name}
          featured={sceneItems}
          currency={menu?.currency ?? ""}
        />
        <Marquee items={website.hero.highlights} c={c} />
        {website.hero.image ? (
          <PhotoBand image={website.hero.image} text={website.hero.subtitle} c={c} />
        ) : null}
        <WebsiteSections
          website={website}
          c={c}
          featured={featured}
          currency={menu?.currency ?? ""}
        />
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
