import { describe, expect, it } from "vitest";
import { elevationFor } from "./coffee-scene";

describe("hero camera", () => {
  it("starts and ends at the side view, shows the top view mid-story", () => {
    const side = elevationFor(0);
    expect(elevationFor(1)).toBeCloseTo(side, 5);
    expect(elevationFor(0.5)).toBeGreaterThan(1.4);
    expect(elevationFor(0.2)).toBeGreaterThan(side);
    expect(elevationFor(0.2)).toBeLessThan(elevationFor(0.4));
    // Out-of-range progress is clamped.
    expect(elevationFor(-3)).toBeCloseTo(side, 5);
  });
});
