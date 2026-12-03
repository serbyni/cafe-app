import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import type { WebsiteSection } from "@/lib/website/schema";
import { AccentWords, sameText } from "./accent-words";
import { Photo } from "./photo";

type Story = Extract<WebsiteSection, { type: "story" }>;
type Gallery = Extract<WebsiteSection, { type: "gallery" }>;

const inner = "mx-auto w-full max-w-6xl px-gutter md:px-container-margin-desktop";

/**
 * Kiln-style dark block: the owner's story (title with an accent word, text, points, the quote
 * filling in word by word) and the gallery as a swipeable photo strip, on the café's darkest
 * tone. Either part alone is enough.
 */
export async function StoryBlock({
  story,
  gallery,
  c,
}: {
  story: Story | null;
  gallery: Gallery | null;
  c: CafePalette;
}) {
  const t = await getTranslations("home");
  const images = gallery?.images ?? [];
  if (!story && !images.length) return null;
  return (
    <section className="px-xs py-md md:px-sm">
      <div
        className="flex flex-col gap-xl overflow-hidden rounded-3xl py-section"
        style={{ backgroundColor: c.deep, color: c.onDeep }}
      >
        {story ? (
          <div className={`${inner} grid grid-cols-1 items-end gap-xl md:grid-cols-2`}>
            <div className="flex reveal flex-col gap-sm">
              {sameText(t("storyEyebrow"), story.title) ? null : (
                <p
                  className="text-label-sm tracking-widest uppercase"
                  style={{ color: c.deepAccent }}
                >
                  {t("storyEyebrow")}
                </p>
              )}
              <h2 dir="auto" className="font-display text-display-lg md:text-hero">
                <AccentWords text={story.title} accent={c.deepAccent} />
              </h2>
            </div>
            <p className="reveal text-body-lg whitespace-pre-line opacity-85">{story.text}</p>
          </div>
        ) : null}

        {story?.points.length ? (
          <ul className={`${inner} grid grid-cols-1 gap-sm sm:grid-cols-2 lg:grid-cols-4`}>
            {story.points.map((p) => (
              <li
                key={p.title}
                className="flex reveal flex-col gap-xs rounded-2xl border p-md"
                style={{ borderColor: `${c.onDeep}33` }}
              >
                <Icon name="check_circle" className="text-icon-xl" />
                <span className="font-display text-headline-md">{p.title}</span>
                {p.text ? <span className="text-body-sm opacity-80">{p.text}</span> : null}
              </li>
            ))}
          </ul>
        ) : null}

        {story?.image && !images.length ? (
          <div className={inner}>
            <Photo
              image={story.image}
              className="aspect-video w-full reveal rounded-2xl md:aspect-map"
            />
          </div>
        ) : null}

        {images.length ? (
          <ul
            aria-label={gallery?.title}
            className="flex snap-x snap-mandatory gap-md overflow-x-auto px-gutter pb-sm md:px-container-margin-desktop"
          >
            {[...(story?.image ? [story.image] : []), ...images].map((img) => (
              <li
                key={img.path}
                className="group relative w-4/5 shrink-0 snap-center overflow-hidden rounded-2xl sm:w-96"
              >
                <Photo
                  image={img}
                  className="aspect-portrait w-full transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none"
                />
              </li>
            ))}
          </ul>
        ) : null}

        {story?.quote ? (
          <figure className={`${inner} text-center`}>
            <blockquote className="font-display text-headline-md md:text-display-lg">
              “
              {story.quote
                .split(/\s+/)
                .filter(Boolean)
                .map((w, i) => (
                  <span key={i} className="ink">
                    {w}{" "}
                  </span>
                ))}
              ”
            </blockquote>
            {story.quoteAuthor ? (
              <figcaption className="mt-md reveal text-body-lg" style={{ color: c.deepAccent }}>
                — {story.quoteAuthor}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </div>
    </section>
  );
}
