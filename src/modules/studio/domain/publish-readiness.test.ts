import { describe, expect, it } from "vitest";
import { missingForPublish } from "./publish-readiness";

const complete = {
  en: {
    title: "Frog",
    description: "A frog.",
    story: "Once upon a time.",
    alt: "A green frog in a hat",
  },
  hasMainImage: true,
};

describe("missingForPublish", () => {
  it("is empty when English is complete and the main image has alt text", () => {
    expect(missingForPublish(complete)).toEqual([]);
  });

  it("lists every missing piece in a stable order", () => {
    expect(
      missingForPublish({
        en: { title: " ", description: "", story: "", alt: "" },
        hasMainImage: false,
      }),
    ).toEqual(["title", "description", "story", "mainImage", "mainAlt"]);
  });

  it("asks for alt text on its own once the image is there", () => {
    expect(missingForPublish({ ...complete, hasMainImage: false })).toEqual([
      "mainImage",
    ]);
    expect(
      missingForPublish({ ...complete, en: { ...complete.en, alt: "  " } }),
    ).toEqual(["mainAlt"]);
  });
});
