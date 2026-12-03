import { describe, expect, it } from "vitest";
import { HAT_NAMES } from "./Hat";
import { hatForPlate } from "./hat-for";

describe("hatForPlate", () => {
  it("is deterministic and always returns a known hat", () => {
    for (let plate = 1; plate < 40; plate++) {
      expect(HAT_NAMES).toContain(hatForPlate(plate));
      expect(hatForPlate(plate)).toBe(hatForPlate(plate));
    }
  });

  it("varies between neighboring plates", () => {
    expect(hatForPlate(14)).not.toBe(hatForPlate(15));
  });
});
