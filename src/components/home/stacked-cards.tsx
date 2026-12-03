import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";
import type { WebsiteImage, WebsiteSection } from "@/lib/website/schema";
import { AccentWords, sameText } from "./accent-words";
import { Photo } from "./photo";
import { OccasionCardBadge } from "@/components/occasions/occasion-decor";

type HowItWorks = Extract<WebsiteSection, { type: "how_it_works" }>;

const container = "mx-auto w-full max-w-6xl px-gutter md:px-container-margin-desktop";
const STEPS = [
  { key: "Scan", icon: "qr_code_scanner" },
  { key: "Choose", icon: "restaurant_menu" },
  { key: "Enjoy", icon: "local_cafe" },
] as const;
// Each card sticks a little lower than the previous one, so they pile up like a deck.
const STICK = ["top-20", "top-24", "top-28"] as const;

/**
 * "How it works" as Kiln-style stacked cards: 01 Scan / 02 Choose / 03 Enjoy, big numbers in the
 * display font, the owner's photos (hero, story, gallery) or a café-colour panel with an icon.
 * Each card is sticky: the next one slides over it while scrolling.
 */
export async function StackedCards({
  s,
  c,
  photos,
}: {
  s: HowItWorks;
  c: CafePalette;
  photos: WebsiteImage[];
}) {
  const t = await getTranslations("home");
  const tones = [
    { bg: c.container, fg: c.onContainer, num: c.primary },
    { bg: c.variant, fg: c.onVariant, num: c.primary },
    { bg: c.deep, fg: c.onDeep, num: c.deepAccent },
  ];
  return (
    <section className={`${container} flex flex-col gap-xl py-section`}>
      <div className="flex max-w-card-md reveal flex-col gap-sm">
        {sameText(t("eyebrowHow"), s.title) ? null : (
          <p className="text-label-sm tracking-widest uppercase" style={{ color: c.primary }}>
            {t("eyebrowHow")}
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
      <ol className="flex flex-col gap-section">
        {STEPS.map((step, i) => {
          const tone = tones[i];
          const photo = photos[i];
          return (
            <li
              key={step.key}
              className={`sticky ${STICK[i]} grid min-h-96 grid-cols-1 overflow-hidden rounded-3xl shadow-card-warm md:grid-cols-2`}
              style={{ backgroundColor: tone.bg, color: tone.fg }}
            >
              <OccasionCardBadge className="end-md top-md h-16 w-16" />
              <div className="flex flex-col justify-center gap-sm p-lg md:p-xl">
                <span
                  className="font-display text-hero leading-none tabular-nums"
                  style={{ color: tone.num }}
                  aria-label={t("stepLabel", { n: i + 1 })}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 dir="auto" className="font-display text-display-lg">
                  {t(`step${step.key}Title`)}
                </h3>
                <p className="max-w-card-sm text-body-lg opacity-90">{t(`step${step.key}Text`)}</p>
              </div>
              <div className="relative min-h-60 md:min-h-full">
                {photo ? (
                  <Photo image={photo} className="absolute inset-0 h-full w-full" />
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ backgroundColor: tone.num, color: tone.bg }}
                  >
                    <Icon name={step.icon} className="text-icon-3xl" />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
