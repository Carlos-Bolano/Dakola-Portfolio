import { describe, expect, it } from "vitest";
import {
  completenessLabel,
  toArtworkListRow,
  type ArtworkListSource,
} from "./artwork-list";

const full = {
  title: "The Frog",
  slug: "the-frog",
  description: "d",
  story: "s",
};

const source: ArtworkListSource = {
  id: "a1",
  plateNo: 14,
  year: 2025,
  room: "mustard",
  status: "published",
  collectionId: "c1",
  thumbnailPath: null,
  translations: {
    en: full,
    es: { ...full, title: "La rana", slug: "la-rana", story: "" },
  },
};

const collections = new Map([["c1", { en: "Hats", es: "Sombreros" }]]);

describe("toArtworkListRow", () => {
  it("maps the row in the studio language", () => {
    const row = toArtworkListRow(source, collections, "es");
    expect(row).toMatchObject({
      id: "a1",
      plateLabel: "Nº 014",
      title: "La rana",
      collection: "Sombreros",
      year: 2025,
      status: "published",
      completeness: { en: true, es: false },
      view: { locale: "es", slug: "la-rana" },
    });
  });

  it("falls back to the other language for a blank title or collection", () => {
    const row = toArtworkListRow(
      {
        ...source,
        translations: { en: full, es: { ...full, title: " ", slug: "x" } },
      },
      new Map([["c1", { en: "Hats" }]]),
      "es",
    );
    expect(row.title).toBe("The Frog");
    expect(row.collection).toBe("Hats");
  });

  it("has no title, collection or view link when there is nothing to show", () => {
    const row = toArtworkListRow(
      {
        ...source,
        status: "draft",
        collectionId: null,
        year: null,
        translations: {},
      },
      collections,
      "en",
    );
    expect(row.title).toBeNull();
    expect(row.collection).toBeNull();
    expect(row.year).toBeNull();
    expect(row.view).toBeNull();
    expect(row.completeness).toEqual({ en: false, es: false });
  });

  it("only links published artworks to the public site", () => {
    const row = toArtworkListRow(
      { ...source, status: "draft" },
      collections,
      "en",
    );
    expect(row.view).toBeNull();
  });
});

describe("completenessLabel", () => {
  it("marks complete languages with a check", () => {
    expect(completenessLabel({ en: true, es: true }, "draft")).toBe(
      "EN ✓ · ES ✓",
    );
  });

  it("names an incomplete language with the localized draft word", () => {
    expect(completenessLabel({ en: true, es: false }, "draft")).toBe(
      "EN ✓ · ES draft",
    );
    expect(completenessLabel({ en: false, es: true }, "borrador")).toBe(
      "EN borrador · ES ✓",
    );
  });
});
