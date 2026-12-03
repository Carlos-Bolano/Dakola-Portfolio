import { describe, expect, it } from "vitest";
import { parseTurn, serializeTurn, turnOffset } from "./page-turn";

describe("page turn", () => {
  it("slides in from the right for next and from the left for previous", () => {
    expect(turnOffset("next")).toBe(24);
    expect(turnOffset("prev")).toBe(-24);
  });

  it("round-trips a fresh turn", () => {
    expect(parseTurn(serializeTurn("next", 1000), 2000)).toBe("next");
    expect(parseTurn(serializeTurn("prev", 1000), 2000)).toBe("prev");
  });

  it("ignores stale, malformed or missing values", () => {
    expect(parseTurn(serializeTurn("next", 1000), 1000 + 6000)).toBeNull();
    expect(parseTurn("sideways:1000", 1500)).toBeNull();
    expect(parseTurn("next", 1500)).toBeNull();
    expect(parseTurn("next:abc", 1500)).toBeNull();
    expect(parseTurn(null, 1500)).toBeNull();
  });
});
