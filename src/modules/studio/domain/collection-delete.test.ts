import { describe, expect, it } from "vitest";
import { decideCollectionDelete } from "./collection-delete";

describe("decideCollectionDelete", () => {
  it("allows deleting an empty collection", () => {
    expect(decideCollectionDelete(0)).toEqual({ allowed: true });
  });

  it("refuses while artworks still belong to it, saying how many", () => {
    expect(decideCollectionDelete(3)).toEqual({
      allowed: false,
      reason: "hasArtworks",
      artworkCount: 3,
    });
  });
});
