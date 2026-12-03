import { describe, expect, it } from "vitest";
import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import type { CollectionRecord } from "@/modules/collections/domain/collection";
import type { SketchRecord } from "@/modules/sketchbook/domain/sketch";
import {
  mostRecentFirst,
  pickFeaturedArtwork,
  pickFeaturedCollections,
  pickSelectedWorlds,
  pickSketchPreview,
} from "./selection";

const art = (
  id: string,
  publishedAt: string | null,
  plateNo = 1,
  status: "draft" | "published" = "published",
) =>
  ({
    artwork: { id, publishedAt, plateNo, status },
    translations: {},
    images: [],
  }) as unknown as ArtworkRecord;

const col = (
  id: string,
  displayOrder: number,
  coverArtworkId: string | null,
  artworkCount = 1,
  published = true,
) =>
  ({
    collection: { id, displayOrder, coverArtworkId, published },
    translations: {},
    artworkCount,
  }) as unknown as CollectionRecord;

const sketch = (id: string, sort: number, published = true) =>
  ({
    sketch: { id, sort, published },
    translations: {},
    variants: {},
  }) as unknown as SketchRecord;

const ids = (list: readonly ArtworkRecord[]) => list.map((r) => r.artwork.id);

describe("mostRecentFirst", () => {
  it("orders by publish date descending, then plate number descending", () => {
    const sorted = mostRecentFirst([
      art("old", "2025-01-01T00:00:00Z", 1),
      art("tie-low", "2025-06-01T00:00:00Z", 2),
      art("new", "2025-09-01T00:00:00Z", 3),
      art("tie-high", "2025-06-01T00:00:00Z", 9),
      art("undated", null, 99),
    ]);
    expect(ids(sorted)).toEqual([
      "new",
      "tie-high",
      "tie-low",
      "old",
      "undated",
    ]);
  });

  it("breaks ties between undated artworks by plate number", () => {
    const sorted = mostRecentFirst([
      art("high", null, 5),
      art("low", null, 1),
      art("mid", null, 3),
    ]);
    expect(ids(sorted)).toEqual(["high", "mid", "low"]);
  });

  it("does not mutate its input", () => {
    const input = [
      art("a", "2025-01-01T00:00:00Z"),
      art("b", "2025-02-01T00:00:00Z"),
    ];
    mostRecentFirst(input);
    expect(ids(input)).toEqual(["a", "b"]);
  });
});

describe("pickFeaturedArtwork", () => {
  const artworks = [
    art("a", "2025-01-01T00:00:00Z"),
    art("b", "2025-03-01T00:00:00Z"),
    art("c", "2025-02-01T00:00:00Z"),
  ];

  it("is the cover of the first published collection by display order", () => {
    const collections = [col("x", 2, "a"), col("y", 1, "c")];
    expect(pickFeaturedArtwork(collections, artworks)?.artwork.id).toBe("c");
  });

  it("skips collections that are unpublished or whose cover is missing", () => {
    const collections = [
      col("x", 1, "a", 1, false),
      col("y", 2, null),
      col("z", 3, "gone"),
      col("w", 4, "c"),
    ];
    expect(pickFeaturedArtwork(collections, artworks)?.artwork.id).toBe("c");
  });

  it("ignores a cover that is not a published artwork", () => {
    const withDraft = [...artworks, art("d", null, 4, "draft")];
    const collections = [col("x", 1, "d"), col("y", 2, "a")];
    expect(pickFeaturedArtwork(collections, withDraft)?.artwork.id).toBe("a");
  });

  it("falls back to the most recent published artwork", () => {
    expect(pickFeaturedArtwork([], artworks)?.artwork.id).toBe("b");
    expect(pickFeaturedArtwork([col("x", 1, null)], artworks)?.artwork.id).toBe(
      "b",
    );
  });

  it("is null when nothing is published", () => {
    expect(pickFeaturedArtwork([], [])).toBeNull();
    expect(pickFeaturedArtwork([], [art("d", null, 1, "draft")])).toBeNull();
  });
});

describe("pickFeaturedCollections", () => {
  it("takes the first published, non-empty collections by display order", () => {
    const list = [
      col("e", 5, null, 1),
      col("a", 1, null, 2),
      col("empty", 2, null, 0),
      col("draft", 3, null, 4, false),
      col("b", 4, null, 1),
      col("c", 6, null, 1),
      col("d", 7, null, 1),
    ];
    expect(
      pickFeaturedCollections(list, 4).map((c) => c.collection.id),
    ).toEqual(["a", "b", "e", "c"]);
  });

  it("defaults to four and returns fewer when fewer exist", () => {
    const list = [1, 2, 3, 4, 5].map((n) => col(`c${n}`, n, null));
    expect(pickFeaturedCollections(list)).toHaveLength(4);
    expect(pickFeaturedCollections(list.slice(0, 2))).toHaveLength(2);
  });
});

describe("pickSelectedWorlds", () => {
  const artworks = Array.from({ length: 10 }, (_, i) =>
    art(`w${i}`, `2025-01-${String(i + 1).padStart(2, "0")}T00:00:00Z`, i + 1),
  );

  it("takes the most recent artworks, excluding the featured one", () => {
    const picked = pickSelectedWorlds(artworks, "w9", 3);
    expect(ids(picked)).toEqual(["w8", "w7", "w6"]);
  });

  it("is deterministic regardless of input order", () => {
    const shuffled = [...artworks].reverse();
    expect(ids(pickSelectedWorlds(shuffled, "w9", 5))).toEqual(
      ids(pickSelectedWorlds(artworks, "w9", 5)),
    );
  });

  it("ignores drafts and returns all when fewer than the limit exist", () => {
    const few = [
      art("a", "2025-01-01T00:00:00Z"),
      art("b", "2025-01-02T00:00:00Z"),
      art("d", null, 3, "draft"),
    ];
    expect(ids(pickSelectedWorlds(few, "a", 7))).toEqual(["b"]);
    expect(ids(pickSelectedWorlds(few, null, 7))).toEqual(["b", "a"]);
  });
});

describe("pickSketchPreview", () => {
  it("takes the first published sketches by sort", () => {
    const list = [
      sketch("c", 3),
      sketch("a", 1),
      sketch("hidden", 2, false),
      sketch("b", 4),
    ];
    expect(pickSketchPreview(list, 2).map((s) => s.sketch.id)).toEqual([
      "a",
      "c",
    ]);
    expect(pickSketchPreview(list).map((s) => s.sketch.id)).toEqual([
      "a",
      "c",
      "b",
    ]);
  });
});
