import { describe, expect, it } from "vitest";
import { accentWords } from "./accent-words";

describe("accent words", () => {
  it("colours the last word by default", () => {
    expect(accentWords("Welcome to Lune")).toEqual([
      { word: "Welcome", accent: false },
      { word: "to", accent: false },
      { word: "Lune", accent: true },
    ]);
    expect(accentWords("Bienvenue")).toEqual([{ word: "Bienvenue", accent: false }]);
  });

  it("uses the words the owner marks with stars", () => {
    expect(accentWords("Slow coffee for *fast* mornings.").map((w) => w.accent)).toEqual([
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(accentWords("Le *meilleur*, café!")[1]).toEqual({ word: "meilleur,", accent: true });
  });
});
