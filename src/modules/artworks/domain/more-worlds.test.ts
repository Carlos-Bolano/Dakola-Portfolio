import { describe, expect, it } from "vitest";
import type { ArtworkRecord } from "./artwork";
import { selectMoreWorlds } from "./more-worlds";

const record = (id: string, collectionId: string | null): ArtworkRecord =>
  ({
    artwork: { id, collectionId },
    translations: {},
    images: [],
  }) as unknown as ArtworkRecord;

const ids = (list: readonly ArtworkRecord[]) => list.map((r) => r.artwork.id);

describe("selectMoreWorlds", () => {
  const list = [
    record("a", "x"),
    record("b", "y"),
    record("c", "x"),
    record("d", "y"),
    record("e", "x"),
    record("f", null),
  ];

  it("never includes the current artwork", () => {
    expect(ids(selectMoreWorlds(list, "a", 10))).not.toContain("a");
  });

  it("puts artworks of the same collection first", () => {
    expect(ids(selectMoreWorlds(list, "a", 3))).toEqual(["c", "e", "b"]);
  });

  it("walks the order after the current artwork, wrapping around", () => {
    expect(ids(selectMoreWorlds(list, "e", 2))).toEqual(["a", "c"]);
  });

  it("fills from other collections when the collection is small", () => {
    const small = [record("a", "x"), record("b", "y"), record("c", "z")];
    expect(ids(selectMoreWorlds(small, "a", 3))).toEqual(["b", "c"]);
  });

  it("treats a missing collection as having no siblings", () => {
    expect(ids(selectMoreWorlds(list, "f", 3))).toEqual(["a", "b", "c"]);
  });

  it("returns at most the limit and fewer when not enough exist", () => {
    expect(selectMoreWorlds(list, "a", 4)).toHaveLength(4);
    expect(selectMoreWorlds([record("a", null)], "a", 3)).toEqual([]);
    expect(selectMoreWorlds(list.slice(0, 3), "a", 4)).toHaveLength(2);
  });

  it("is deterministic and does not mutate its input", () => {
    const copy = [...list];
    expect(ids(selectMoreWorlds(list, "c", 3))).toEqual(
      ids(selectMoreWorlds(list, "c", 3)),
    );
    expect(list).toEqual(copy);
  });

  it("starts from the beginning when the id is unknown", () => {
    expect(ids(selectMoreWorlds(list, "zzz", 2))).toEqual(["a", "b"]);
  });
});
