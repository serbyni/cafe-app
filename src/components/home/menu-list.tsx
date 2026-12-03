import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import type { PublicMenu } from "@/lib/menu/public";
import { formatPrice } from "@/lib/menu/schema";
import type { WebsiteSection } from "@/lib/website/schema";
import { AccentWords, sameText } from "./accent-words";
import { MenuTabs, type MenuTab } from "./menu-tabs";
import { OccasionButtonIcon, OccasionWiggle } from "@/components/occasions/occasion-decor";

type Specialties = Extract<WebsiteSection, { type: "specialties" }>;

const container = "mx-auto w-full max-w-6xl px-gutter md:px-container-margin-desktop";
const ROWS = 6;
const CATEGORY_TABS = 4;

/**
 * Kiln-style menu on the home page: big item names and prices from the live menu, in tabs —
 * "Popular" (the featured items) then the first categories — and a link to the full menu.
 */
export async function MenuList({
  s,
  c,
  menu,
}: {
  s: Specialties;
  c: CafePalette;
  menu: PublicMenu;
}) {
  const t = await getTranslations("home");
  const featured = menu.categories.flatMap((cat) => cat.items).filter((i) => i.isFeatured);
  const featuredIds = new Set(featured.map((i) => i.id));
  const row = (i: PublicMenu["categories"][number]["items"][number]) => ({
    id: i.id,
    name: i.name,
    description: i.description,
    price: formatPrice(i.price, menu.currency),
    tag: featuredIds.has(i.id) ? t("popular") : null,
    soldOut: !i.isAvailable,
  });
  const tabs: MenuTab[] = [
    ...(featured.length
      ? [{ key: "popular", label: t("popular"), rows: featured.slice(0, ROWS).map(row) }]
      : []),
    ...menu.categories
      .filter((cat) => cat.items.length)
      .slice(0, CATEGORY_TABS)
      .map((cat) => ({ key: cat.id, label: cat.name, rows: cat.items.slice(0, ROWS).map(row) })),
  ].map((tab) =>
    // Inside the Popular tab, every item is popular: no chip.
    tab.key === "popular" ? { ...tab, rows: tab.rows.map((r) => ({ ...r, tag: null })) } : tab,
  );
  if (!tabs.length) return null;
  return (
    <section className={`${container} flex flex-col gap-lg py-section`}>
      <div className="flex max-w-card-md reveal flex-col gap-sm">
        {sameText(t("menuEyebrow"), s.title) ? null : (
          <p className="text-label-sm tracking-widest uppercase" style={{ color: c.primary }}>
            {t("menuEyebrow")}
          </p>
        )}
        <h2
          dir="auto"
          className="font-display text-display-lg md:text-hero"
          style={{ color: c.onSurface }}
        >
          <AccentWords text={s.title} accent={c.primary} />
        </h2>
        {s.text ? <p className="text-body-lg text-on-surface-variant">{s.text}</p> : null}
      </div>
      <MenuTabs
        tabs={tabs}
        label={s.title}
        soldOut={t("soldOut")}
        colors={{
          primary: c.primary,
          onPrimary: c.onPrimary,
          text: c.onSurface,
          muted: c.onVariant,
          line: c.variant,
        }}
      />
      <OccasionWiggle className="inline-flex w-fit">
        <Link
          href="/menu"
          className="inline-flex w-fit items-center gap-xs rounded-2xl px-xl py-md text-body-lg font-semibold transition-transform hover:scale-105"
          style={{ backgroundColor: c.deep, color: c.onDeep }}
        >
          <Icon name="restaurant_menu" className="text-icon-xl" /> {t("viewFullMenu")}
          <Icon name="arrow_forward" className="text-icon-lg" flipRtl />
          <OccasionButtonIcon className="h-6 w-6" />
        </Link>
      </OccasionWiggle>
    </section>
  );
}
