import { describe, expect, it } from "vitest";
import { DEFAULT_RANGE, parseRange, rangeStart } from "./range";

describe("parseRange", () => {
  it("accepts the three ranges", () => {
    expect(parseRange("7")).toBe("7");
    expect(parseRange("30")).toBe("30");
    expect(parseRange("all")).toBe("all");
  });

  it("falls back to 30 days for anything else", () => {
    expect(DEFAULT_RANGE).toBe("30");
    expect(parseRange(undefined)).toBe("30");
    expect(parseRange("")).toBe("30");
    expect(parseRange("90")).toBe("30");
    expect(parseRange(["7", "all"])).toBe("30");
  });
});

describe("rangeStart", () => {
  const now = new Date("2026-12-03T15:42:00Z");

  it("starts a 7 day range at the beginning of the UTC day six days ago (today counts)", () => {
    expect(rangeStart("7", now)?.toISOString()).toBe(
      "2026-11-27T00:00:00.000Z",
    );
  });

  it("starts a 30 day range 29 days back", () => {
    expect(rangeStart("30", now)?.toISOString()).toBe(
      "2026-11-04T00:00:00.000Z",
    );
  });

  it("has no start for all time", () => {
    expect(rangeStart("all", now)).toBeNull();
  });

  it("is stable around midnight UTC", () => {
    expect(
      rangeStart("7", new Date("2026-12-03T00:00:00Z"))?.toISOString(),
    ).toBe("2026-11-27T00:00:00.000Z");
    expect(
      rangeStart("7", new Date("2026-12-03T23:59:59Z"))?.toISOString(),
    ).toBe("2026-11-27T00:00:00.000Z");
  });
});
