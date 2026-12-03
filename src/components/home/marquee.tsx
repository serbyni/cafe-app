import { Icon } from "@/components/ui/icon";
import type { CafePalette } from "@/lib/cafes/theme";

/**
 * Endless band of the café's highlights (Wi-Fi, terrace…), in its colours. The list is drawn
 * twice and slides by half its width, so the loop is seamless; still under reduced motion.
 */
export function Marquee({
  items,
  c,
}: {
  items: { icon: string; label: string }[];
  c: Pick<CafePalette, "deep" | "onDeep" | "deepAccent">;
}) {
  if (!items.length) return null;
  // Enough copies to fill wide screens before the loop repeats.
  const row = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) }, () => items).flat();
  return (
    <div
      className="relative overflow-hidden py-lg"
      style={{ backgroundColor: c.deep, color: c.onDeep }}
    >
      <ul className="flex w-max gap-xl pause-on-hover motion-safe:animate-marquee" dir="ltr">
        {[...row, ...row].map((h, i) => (
          <li
            key={i}
            aria-hidden={i >= row.length ? true : undefined}
            className="inline-flex items-center gap-lg font-display text-headline-md whitespace-nowrap md:text-display-lg"
          >
            <Icon name={h.icon} className="text-icon-xl" />
            {h.label}
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: c.deepAccent }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
