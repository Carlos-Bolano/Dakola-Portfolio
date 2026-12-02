import { describe, expect, it } from "vitest";
import { isSketchLocaleComplete } from "./completeness";

describe("isSketchLocaleComplete", () => {
  it("requires a caption", () => {
    expect(isSketchLocaleComplete({ caption: "Frog" })).toBe(true);
    expect(isSketchLocaleComplete({ caption: "  " })).toBe(false);
    expect(isSketchLocaleComplete(undefined)).toBe(false);
  });
});
