import { formatPrice, type OptionGroup } from "./schema";

/**
 * One line per option group for places that only show options (3D book):
 * "Size: Small · Medium +0.500 TND · Large +1.000 TND (sold out)".
 */
export function optionLines(
  groups: OptionGroup[],
  currency: string,
  labels: { soldOut: string; line: (group: string, choices: string) => string },
): string[] {
  return groups.map((g) =>
    labels.line(
      g.name,
      g.choices
        .map(
          (ch) =>
            ch.name +
            (ch.price ? ` +${formatPrice(ch.price, currency)}` : "") +
            (ch.isAvailable ? "" : ` (${labels.soldOut})`),
        )
        .join(" · "),
    ),
  );
}
