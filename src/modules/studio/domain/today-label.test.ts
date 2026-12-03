import { describe, expect, it } from "vitest";
import { formatCount, formatDay, todayLabel } from "./today-label";

describe("todayLabel", () => {
  const thursday = new Date("2026-11-26T09:30:00Z");

  it("reads like the design in English", () => {
    expect(todayLabel(thursday, "en")).toBe("Thursday · November 26");
  });

  it("reads like the design in Spanish", () => {
    expect(todayLabel(thursday, "es")).toBe("Jueves · 26 de noviembre");
  });

  it("uses the UTC day, so the server timezone never matters", () => {
    expect(todayLabel(new Date("2026-12-03T23:59:00Z"), "en")).toBe(
      "Thursday · December 3",
    );
  });
});

describe("formatCount", () => {
  it("groups thousands for each language", () => {
    expect(formatCount(48210, "en")).toBe("48,210");
    expect(formatCount(48210, "es")).toBe("48,210");
    expect(formatCount(0, "en")).toBe("0");
  });
});

describe("formatDay", () => {
  it("writes a UTC day short, in the studio language", () => {
    expect(formatDay("2026-12-03", "en")).toBe("Dec 3");
    expect(formatDay("2026-12-03", "es")).toBe("3 dic");
  });
});
