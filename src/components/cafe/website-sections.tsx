import { MenuList } from "@/components/home/menu-list";
import { StackedCards } from "@/components/home/stacked-cards";
import { StoryBlock } from "@/components/home/story-block";
import type { CafePalette } from "@/lib/cafes/theme";
import type { PublicMenu } from "@/lib/menu/public";
import type { Website, WebsiteImage, WebsiteSection } from "@/lib/website/schema";

/*
 * Sections of the café website (published from the owner's Website editor), in the owner's
 * order, Kiln-style: "How it works" as stacked photo cards, the story and the gallery together in
 * a dark block, the specialties as a big menu list (live menu, in tabs). Same fields as before:
 * only the presentation changed.
 */

type Section<T extends WebsiteSection["type"]> = Extract<WebsiteSection, { type: T }>;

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

/** The owner's photos, for the stacked cards: hero, story, then gallery. */
export function websitePhotos(website: Website): WebsiteImage[] {
  const story = website.sections.find((s): s is Section<"story"> => s.type === "story");
  const gallery = website.sections.find((s): s is Section<"gallery"> => s.type === "gallery");
  return [
    website.hero.image,
    story?.enabled ? story.image : null,
    ...(gallery?.enabled ? gallery.images : []),
  ].filter((x): x is WebsiteImage => !!x);
}

/** Enabled sections in the owner's order (story + gallery share one block). */
export function WebsiteSections({
  website,
  c,
  menu,
}: {
  website: Website;
  c: CafePalette;
  menu: PublicMenu | null;
}) {
  const enabled = website.sections.filter((s) => s.enabled);
  const story = enabled.find((s): s is Section<"story"> => s.type === "story") ?? null;
  const gallery = enabled.find((s): s is Section<"gallery"> => s.type === "gallery") ?? null;
  let storyShown = false;
  return enabled.map((s) => {
    switch (s.type) {
      case "how_it_works":
        return <StackedCards key={s.type} s={s} c={c} photos={websitePhotos(website)} />;
      case "story":
      case "gallery":
        if (storyShown) return null;
        storyShown = true;
        return <StoryBlock key="story" story={story} gallery={gallery} c={c} />;
      case "specialties":
        return menu ? <MenuList key={s.type} s={s} c={c} menu={menu} /> : null;
    }
  });
}
