import { describe, expect, it } from "vitest";
import { sketchRotation } from "./rotation";

const IDS = Array.from(
  { length: 500 },
  (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
);

describe("sketchRotation", () => {
  it("is stable across calls", () => {
    for (const id of IDS.slice(0, 20)) {
      expect(sketchRotation(id)).toBe(sketchRotation(id));
    }
  });

  it("is never zero and its magnitude is within [1, 2] degrees", () => {
    for (const id of IDS) {
      const abs = Math.abs(sketchRotation(id));
      expect(abs).toBeGreaterThanOrEqual(1);
      expect(abs).toBeLessThanOrEqual(2);
    }
  });

  it("produces both tilt directions and several distinct values", () => {
    const values = IDS.map(sketchRotation);
    expect(values.some((v) => v > 0)).toBe(true);
    expect(values.some((v) => v < 0)).toBe(true);
    expect(new Set(values).size).toBeGreaterThan(10);
  });
});
