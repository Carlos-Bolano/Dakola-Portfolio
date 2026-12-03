import { describe, expect, it } from "vitest";
import type { CollectionRecord } from "./collection";
import { publishedInOrder } from "./published";

const col = (id: string, displayOrder: number, published = true) =>
  ({
    collection: { id, displayOrder, published },
    translations: {},
    artworkCount: 1,
  }) as unknown as CollectionRecord;

describe("publishedInOrder", () => {
  it("keeps published collections sorted by display order", () => {
    const input = [col("c", 3), col("hidden", 2, false), col("a", 1)];
    expect(publishedInOrder(input).map((c) => c.collection.id)).toEqual([
      "a",
      "c",
    ]);
    expect(input).toHaveLength(3);
  });
});
