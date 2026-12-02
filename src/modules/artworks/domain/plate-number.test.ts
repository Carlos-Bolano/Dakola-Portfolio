import { describe, expect, it } from "vitest";
import { formatPlateNo } from "./plate-number";

describe("formatPlateNo", () => {
  it("pads to three digits", () => {
    expect(formatPlateNo(14)).toBe("Nº 014");
    expect(formatPlateNo(1)).toBe("Nº 001");
  });

  it("does not truncate larger numbers", () => {
    expect(formatPlateNo(100)).toBe("Nº 100");
    expect(formatPlateNo(1234)).toBe("Nº 1234");
  });

  it("rejects non-positive or non-integer numbers", () => {
    expect(() => formatPlateNo(0)).toThrow(RangeError);
    expect(() => formatPlateNo(-3)).toThrow(RangeError);
    expect(() => formatPlateNo(1.5)).toThrow(RangeError);
  });
});
