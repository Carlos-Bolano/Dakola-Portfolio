import { describe, expect, it } from "vitest";
import { ogEyebrow } from "./og-eyebrow";

describe("ogEyebrow", () => {
  it("shows the plate label once", () => {
    expect(ogEyebrow(14)).toBe("Nº 014");
    expect(ogEyebrow(14).match(/Nº/g)).toHaveLength(1);
  });
});
