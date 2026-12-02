import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { BASE_THEME, ROOMS, ROOM_THEME } from "./rooms";

const AA_NORMAL_TEXT = 4.5;

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for identical colors", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#38291F", "#38291F")).toBeCloseTo(1, 5);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#2F5D5E", "#F1E8D6")).toBeCloseTo(
      contrastRatio("#F1E8D6", "#2F5D5E"),
      10,
    );
  });
});

describe("room themes", () => {
  it("defines every room", () => {
    expect([...ROOMS].sort()).toEqual(Object.keys(ROOM_THEME).sort());
  });

  it.each(ROOMS)("%s fg/bg meets WCAG AA for normal text", (room) => {
    const { bg, fg } = ROOM_THEME[room];
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it("cream/ink base pair meets WCAG AA for normal text", () => {
    expect(contrastRatio(BASE_THEME.fg, BASE_THEME.bg)).toBeGreaterThanOrEqual(
      AA_NORMAL_TEXT,
    );
  });
});
