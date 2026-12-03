import { describe, expect, it } from "vitest";
import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import type { CollectionRecord } from "./collection";
import { nextCollection, pickFeatured } from "./featured";

const art = (id: string) =>
  ({
    artwork: { id },
    translations: {},
    images: [],
  }) as unknown as ArtworkRecord;
const col = (id: string) =>
  ({ collection: { id }, translations: {} }) as unknown as CollectionRecord;

describe("pickFeatured", () => {
  const list = [art("a"), art("b"), art("c")];

  it("uses the cover artwork and keeps the rest in order", () => {
    const { featured, rest } = pickFeatured(list, "b");
    expect(featured?.artwork.id).toBe("b");
    expect(rest.map((r) => r.artwork.id)).toEqual(["a", "c"]);
  });

  it("falls back to the first artwork when the cover is unset or absent", () => {
    expect(pickFeatured(list, null).featured?.artwork.id).toBe("a");
    expect(pickFeatured(list, "zzz").featured?.artwork.id).toBe("a");
    expect(pickFeatured(list, "zzz").rest).toHaveLength(2);
  });

  it("handles an empty collection", () => {
    expect(pickFeatured([], null)).toEqual({ featured: null, rest: [] });
  });
});

describe("nextCollection", () => {
  const list = [col("x"), col("y"), col("z")];

  it("returns the following collection and wraps around", () => {
    expect(nextCollection(list, "x")?.collection.id).toBe("y");
    expect(nextCollection(list, "z")?.collection.id).toBe("x");
  });

  it("returns null when there is no other collection", () => {
    expect(nextCollection([col("x")], "x")).toBeNull();
    expect(nextCollection(list, "unknown")).toBeNull();
  });
});
