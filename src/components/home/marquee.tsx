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
  c: { primary: CafePalette["primary"]; onPrimary: string };
}) {
  if (!items.length) return null;
  // Enough copies to fill wide screens before the loop repeats.
  const row = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) }, () => items).flat();
  return (
    <div
      className="relative overflow-hidden py-md"
      style={{ backgroundColor: c.primary, color: c.onPrimary }}
    >
      <ul className="flex w-max gap-xl pause-on-hover motion-safe:animate-marquee" dir="ltr">
        {[...row, ...row].map((h, i) => (
          <li
            key={i}
            aria-hidden={i >= row.length ? true : undefined}
            className="inline-flex items-center gap-sm text-body-lg font-semibold whitespace-nowrap"
          >
            <Icon name={h.icon} className="text-icon-xl" />
            {h.label}
            <span aria-hidden="true" className="opacity-50">
              ✦
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
