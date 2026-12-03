import { describe, expect, it } from "vitest";
import { buildSrcSet } from "./srcset";

const url = (path: string) => `https://cdn.test/${path}`;

describe("buildSrcSet", () => {
  it("orders candidates by width and uses the largest as src", () => {
    const result = buildSrcSet({ "1280": "b.webp", "640": "a.webp" }, url);
    expect(result).toEqual({
      srcSet: "https://cdn.test/a.webp 640w, https://cdn.test/b.webp 1280w",
      src: "https://cdn.test/b.webp",
    });
  });

  it("ignores non-numeric widths and blank paths", () => {
    const result = buildSrcSet(
      { big: "x.webp", "320": "", "480": "c.webp" },
      url,
    );
    expect(result?.srcSet).toBe("https://cdn.test/c.webp 480w");
  });

  it("returns null when there are no usable variants", () => {
    expect(buildSrcSet({}, url)).toBeNull();
    expect(buildSrcSet({ "0": "z.webp" }, url)).toBeNull();
  });
});
