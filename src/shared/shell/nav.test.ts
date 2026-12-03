import { describe, expect, it } from "vitest";
import { instagramHandle, instagramUrl, isNavActive, NAV_ITEMS } from "./nav";

describe("NAV_ITEMS", () => {
  it("lists the four sections in design order", () => {
    expect(NAV_ITEMS.map((i) => i.key)).toEqual([
      "collections",
      "sketchbook",
      "about",
      "contact",
    ]);
  });
});

describe("isNavActive", () => {
  it("marks the exact section active", () => {
    expect(isNavActive("collections", "/collections")).toBe(true);
    expect(isNavActive("about", "/about")).toBe(true);
    expect(isNavActive("about", "/contact")).toBe(false);
  });

  it("keeps Collections active on collection and artwork pages", () => {
    expect(isNavActive("collections", "/collections/[slug]")).toBe(true);
    expect(isNavActive("collections", "/artwork/[slug]")).toBe(true);
  });

  it("marks nothing active on home or unknown pages", () => {
    for (const key of [
      "collections",
      "sketchbook",
      "about",
      "contact",
    ] as const) {
      expect(isNavActive(key, "/")).toBe(false);
      expect(isNavActive(key, "/nope")).toBe(false);
    }
  });
});

describe("instagramUrl", () => {
  it("builds a profile URL from a handle, with or without @", () => {
    expect(instagramUrl("@DAKOLA__")).toBe("https://instagram.com/DAKOLA__");
    expect(instagramUrl("dakola__")).toBe("https://instagram.com/dakola__");
  });

  it("keeps a full URL as is", () => {
    expect(instagramUrl("https://www.instagram.com/dakola__/")).toBe(
      "https://www.instagram.com/dakola__/",
    );
  });

  it("returns null for blank values", () => {
    expect(instagramUrl(null)).toBeNull();
    expect(instagramUrl("  ")).toBeNull();
  });
});

describe("instagramHandle", () => {
  it("shows a handle with a single @", () => {
    expect(instagramHandle("@DAKOLA__")).toBe("@DAKOLA__");
    expect(instagramHandle("dakola__")).toBe("@dakola__");
  });

  it("extracts the handle from a profile URL", () => {
    expect(instagramHandle("https://www.instagram.com/dakola__/")).toBe(
      "@dakola__",
    );
  });

  it("returns null for blank values", () => {
    expect(instagramHandle(undefined)).toBeNull();
    expect(instagramHandle(" ")).toBeNull();
  });
});
