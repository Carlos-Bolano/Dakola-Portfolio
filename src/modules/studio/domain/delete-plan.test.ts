import { describe, expect, it } from "vitest";
import { buildDeletePlan } from "./delete-plan";

describe("buildDeletePlan", () => {
  it("collects originals, image variants and download files per bucket", () => {
    const plan = buildDeletePlan({
      images: [
        {
          original_path: "artworks/a1/main.png",
          variants: {
            "480": "artworks/a1/main-480.webp",
            "960": "artworks/a1/main-960.webp",
          },
        },
        { original_path: "artworks/a1/p1.png", variants: {} },
      ],
      downloads: [{ path: "downloads/a1-phone.png" }],
    });
    expect(plan.originals).toEqual([
      "artworks/a1/main.png",
      "artworks/a1/p1.png",
    ]);
    expect(plan.media).toEqual([
      "artworks/a1/main-480.webp",
      "artworks/a1/main-960.webp",
      "downloads/a1-phone.png",
    ]);
  });

  it("skips blank and non-string paths and removes duplicates", () => {
    const plan = buildDeletePlan({
      images: [
        { original_path: null, variants: { "480": "", "960": "m/a.webp" } },
        { original_path: "  ", variants: { "480": "m/a.webp" } },
        { original_path: "o/x.png", variants: null },
        { original_path: "o/x.png", variants: { "1": 5 } },
      ],
      downloads: [],
    });
    expect(plan.originals).toEqual(["o/x.png"]);
    expect(plan.media).toEqual(["m/a.webp"]);
  });

  it("is empty for an artwork without files", () => {
    expect(buildDeletePlan({ images: [], downloads: [] })).toEqual({
      originals: [],
      media: [],
    });
  });
});
