import { describe, expect, it } from "vitest";
import { sliceLabel, targetRotation } from "./wheel";

describe("lucky wheel", () => {
  it("stops with the won slice under the pointer", () => {
    // 4 slices of 90°: slice 0 spans 0–90°, its middle (45°) must come to the top.
    expect(targetRotation(0, 4) % 360).toBe(315);
    expect(targetRotation(3, 4) % 360).toBe(45);
    // Always turns forward, several full turns.
    expect(targetRotation(1, 4, 720)).toBeGreaterThan(720 + 5 * 360);
  });

  it("shows labels in the visitor's language", () => {
    expect(sliceLabel({ label: "Retentez", i18n: { en: { label: "Try again" } } }, "en")).toBe(
      "Try again",
    );
    expect(sliceLabel({ label: "Retentez", i18n: {} }, "ar")).toBe("Retentez");
  });
});
