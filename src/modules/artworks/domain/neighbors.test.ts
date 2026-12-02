import { describe, expect, it } from "vitest";
import type { ArtworkRecord } from "./artwork";
import { findNeighbors } from "./neighbors";

const record = (id: string): ArtworkRecord =>
  ({ artwork: { id }, translations: {} }) as unknown as ArtworkRecord;

describe("findNeighbors", () => {
  const list = [record("a"), record("b"), record("c")];

  it("returns the surrounding artworks", () => {
    const { previous, next } = findNeighbors(list, "b");
    expect(previous?.artwork.id).toBe("a");
    expect(next?.artwork.id).toBe("c");
  });

  it("wraps around at both ends", () => {
    expect(findNeighbors(list, "a").previous?.artwork.id).toBe("c");
    expect(findNeighbors(list, "c").next?.artwork.id).toBe("a");
  });

  it("returns null neighbors when the artwork is alone", () => {
    expect(findNeighbors([record("a")], "a")).toEqual({
      previous: null,
      next: null,
    });
  });

  it("returns null neighbors when the id is not in the list", () => {
    expect(findNeighbors(list, "zzz")).toEqual({ previous: null, next: null });
  });
});
