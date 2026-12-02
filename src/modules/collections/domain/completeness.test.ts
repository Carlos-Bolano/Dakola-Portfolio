import { describe, expect, it } from "vitest";
import { isCollectionLocaleComplete } from "./completeness";

describe("isCollectionLocaleComplete", () => {
  it("requires name and description", () => {
    expect(isCollectionLocaleComplete({ name: "N", description: "D" })).toBe(
      true,
    );
    expect(isCollectionLocaleComplete({ name: "N", description: "" })).toBe(
      false,
    );
    expect(isCollectionLocaleComplete({ name: " ", description: "D" })).toBe(
      false,
    );
    expect(isCollectionLocaleComplete(undefined)).toBe(false);
  });
});
