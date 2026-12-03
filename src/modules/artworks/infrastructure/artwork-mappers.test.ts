import { describe, expect, it } from "vitest";
import {
  toArtworkImage,
  toArtworkRecord,
  toVariants,
  type ArtworkRow,
} from "./artwork-mappers";

const row: ArtworkRow = {
  id: "a1",
  plate_no: 14,
  year: 2025,
  room: "mustard",
  ratio: "3/4",
  collection_id: null,
  dimensions: null,
  status: "published",
  show_process: true,
  show_inspiration: true,
  show_artist_note: false,
  downloads_enabled: true,
  sort: 1,
  published_at: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  images: [],
  artwork_translations: [
    {
      artwork_id: "a1",
      locale: "es",
      title: "La rana",
      slug: "la-rana",
      description: "",
      story: "",
      inspiration: "",
      artist_note: "",
      alt: "",
      category: "Diseño de personajes",
      medium: "Gouache",
      tools: "Pinceles",
    },
  ],
};

describe("toArtworkRecord", () => {
  it("maps columns to the domain shape and keys translations by locale", () => {
    const record = toArtworkRecord(row);
    expect(record.artwork.plateNo).toBe(14);
    expect(record.artwork.downloadsEnabled).toBe(true);
    expect(record.translations.es?.slug).toBe("la-rana");
    expect(record.translations.en).toBeUndefined();
    expect(record.translations.es).toMatchObject({
      category: "Diseño de personajes",
      medium: "Gouache",
      tools: "Pinceles",
    });
    expect(record.images).toEqual([]);
  });

  it("orders images by kind (main, process, detail) and then by sort", () => {
    const image = (
      id: string,
      kind: "main" | "process" | "detail",
      sort: number,
    ) => ({
      id,
      kind,
      sort,
      variants: {},
      width: null,
      height: null,
      image_translations: [],
    });
    const record = toArtworkRecord({
      ...row,
      images: [
        image("d0", "detail", 0),
        image("p1", "process", 1),
        image("m0", "main", 0),
        image("p0", "process", 0),
      ],
    });
    expect(record.images.map((i) => i.id)).toEqual(["m0", "p0", "p1", "d0"]);
  });
});

describe("toVariants", () => {
  it("keeps only string paths from the jsonb object", () => {
    expect(toVariants({ "640": "a.webp", "1280": 3, bad: null })).toEqual({
      "640": "a.webp",
    });
    expect(toVariants([])).toEqual({});
    expect(toVariants(null)).toEqual({});
  });
});

describe("toArtworkImage", () => {
  it("maps an image row", () => {
    expect(
      toArtworkImage({
        id: "i",
        kind: "main",
        sort: 0,
        variants: {},
        width: 10,
        height: 20,
        image_translations: [
          { locale: "en", caption: "Blush", alt: "A cheek" },
          { locale: "es", caption: "Rubor", alt: "Una mejilla" },
        ],
      }),
    ).toEqual({
      id: "i",
      kind: "main",
      sort: 0,
      variants: {},
      width: 10,
      height: 20,
      translations: {
        en: { caption: "Blush", alt: "A cheek" },
        es: { caption: "Rubor", alt: "Una mejilla" },
      },
    });
  });
});
