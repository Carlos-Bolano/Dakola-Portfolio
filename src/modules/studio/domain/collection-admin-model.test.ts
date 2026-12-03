import { describe, expect, it } from "vitest";
import {
  collectionDisplayName,
  toCollectionForm,
  type StudioCollection,
} from "./collection-admin-model";

function collection(patch: Partial<StudioCollection> = {}): StudioCollection {
  return {
    id: "c1",
    displayOrder: 2,
    room: "mustard",
    coverArtworkId: "a1",
    published: true,
    artworkCount: 2,
    texts: {
      en: {
        name: "Creatures with Hats",
        slug: "hats",
        description: "Dressed.",
      },
      es: { name: "", slug: "hats", description: "" },
    },
    artworks: [],
    ...patch,
  };
}

describe("collectionDisplayName", () => {
  it("uses the studio language, then the other one, then the fallback", () => {
    const c = collection();
    expect(collectionDisplayName(c, "en", "Untitled")).toBe(
      "Creatures with Hats",
    );
    expect(collectionDisplayName(c, "es", "Untitled")).toBe(
      "Creatures with Hats",
    );
    const empty = collection({
      texts: {
        en: { name: " ", slug: "x", description: "" },
        es: { name: "", slug: "x", description: "" },
      },
    });
    expect(collectionDisplayName(empty, "en", "Untitled")).toBe("Untitled");
  });
});

describe("toCollectionForm", () => {
  it("turns a stored collection into the form strings", () => {
    const form = toCollectionForm(collection());
    expect(form.room).toBe("mustard");
    expect(form.coverArtworkId).toBe("a1");
    expect(form.en.name).toBe("Creatures with Hats");
    expect(form.es.slug).toBe("hats");
  });

  it("uses an empty cover for the automatic one", () => {
    expect(
      toCollectionForm(collection({ coverArtworkId: null })).coverArtworkId,
    ).toBe("");
  });
});
