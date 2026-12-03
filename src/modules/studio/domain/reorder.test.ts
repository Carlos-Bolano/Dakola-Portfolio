import { describe, expect, it } from "vitest";
import { moveId, moveItem, orderToSort, sameOrder } from "./reorder";

describe("moveItem", () => {
  it("moves an item to a new index", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
  });

  it("returns a copy and ignores out-of-range or no-op moves", () => {
    const list = ["a", "b"];
    expect(moveItem(list, 0, 0)).toEqual(["a", "b"]);
    expect(moveItem(list, 0, 0)).not.toBe(list);
    expect(moveItem(list, 5, 0)).toEqual(["a", "b"]);
    expect(moveItem(list, 0, -1)).toEqual(["a", "b"]);
    expect(moveItem(list, 0, 2)).toEqual(["a", "b"]);
  });
});

describe("moveId", () => {
  it("moves an id one step up or down", () => {
    expect(moveId(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moveId(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"]);
  });

  it("stays put at the ends and for unknown ids", () => {
    expect(moveId(["a", "b"], "a", -1)).toEqual(["a", "b"]);
    expect(moveId(["a", "b"], "b", 1)).toEqual(["a", "b"]);
    expect(moveId(["a", "b"], "z", 1)).toEqual(["a", "b"]);
  });
});

describe("orderToSort", () => {
  it("numbers the ids from zero in order", () => {
    expect(orderToSort(["x", "y"])).toEqual([
      { id: "x", sort: 0 },
      { id: "y", sort: 1 },
    ]);
  });
});

describe("sameOrder", () => {
  it("compares two id lists", () => {
    expect(sameOrder(["a", "b"], ["a", "b"])).toBe(true);
    expect(sameOrder(["a", "b"], ["b", "a"])).toBe(false);
    expect(sameOrder(["a"], ["a", "b"])).toBe(false);
  });
});
