import { describe, expect, it } from "vitest";
import { localName, nextReward, pointsFor, type CustomerReward } from "./rewards";

const r = (id: string, costPoints: number): CustomerReward => ({
  id,
  name: id,
  i18n: {},
  costPoints,
  kind: "fixed",
  value: 1,
  maxDiscount: null,
  itemName: null,
});

describe("customer rewards", () => {
  it("earns whole points on the amount paid", () => {
    expect(pointsFor(12.15, 1)).toBe(12);
    expect(pointsFor(13.5, 2)).toBe(27);
  });

  it("finds the next reward to save for", () => {
    expect(nextReward(40, [r("a", 30), r("b", 100), r("c", 60)])?.id).toBe("c");
    expect(nextReward(200, [r("a", 30)])).toBeNull();
  });

  it("uses the name in the visitor's language when there is one", () => {
    const x = { name: "Café offert", i18n: { en: { name: "Free coffee" } } };
    expect(localName(x, "en")).toBe("Free coffee");
    expect(localName(x, "ar")).toBe("Café offert");
  });
});
