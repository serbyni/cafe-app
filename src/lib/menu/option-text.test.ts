import { describe, expect, it } from "vitest";
import { optionLines } from "./option-text";

describe("optionLines", () => {
  it("lists every choice with its extra price and sold-out mark", () => {
    const lines = optionLines(
      [
        {
          id: "size",
          name: "Size",
          i18n: {},
          min: 1,
          max: 1,
          choices: [
            { id: "s", name: "Small", i18n: {}, price: 0, isAvailable: true },
            { id: "l", name: "Large", i18n: {}, price: 1, isAvailable: false },
          ],
        },
      ],
      "TND",
      { soldOut: "sold out", line: (g, c) => `${g}: ${c}` },
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Size: Small · Large \+1\.000.*TND \(sold out\)$/);
  });
});
