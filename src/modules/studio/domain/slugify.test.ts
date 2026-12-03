import { describe, expect, it } from "vitest";
import { isValidSlug, slugify } from "./slugify";

describe("slugify", () => {
  it("lowercases and joins words with hyphens", () => {
    expect(slugify("The Frog Who Dressed Up")).toBe("the-frog-who-dressed-up");
  });

  it("strips accents and turns ñ into n", () => {
    expect(slugify("La rana que se arregló")).toBe("la-rana-que-se-arreglo");
    expect(slugify("Gente pequeña")).toBe("gente-pequena");
    expect(slugify("Ünïcödé Ångström")).toBe("unicode-angstrom");
  });

  it("drops apostrophes instead of splitting words", () => {
    expect(slugify("Frog's “Hat”")).toBe("frogs-hat");
    expect(slugify("It’s 3 a.m.")).toBe("its-3-a-m");
  });

  it("collapses punctuation and trims the edges", () => {
    expect(slugify("  --Hello,   world!!  ")).toBe("hello-world");
  });

  it("returns an empty string when nothing usable is left", () => {
    expect(slugify("   ")).toBe("");
    expect(slugify("¡¿?!")).toBe("");
  });

  it("caps the length without leaving a trailing hyphen", () => {
    const slug = slugify(`${"word ".repeat(40)}end`);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("isValidSlug", () => {
  it("accepts lowercase words joined by single hyphens", () => {
    expect(isValidSlug("the-frog-2")).toBe(true);
  });

  it("rejects everything else", () => {
    for (const bad of ["", "Frog", "a b", "a--b", "-a", "a-", "ñu"]) {
      expect(isValidSlug(bad)).toBe(false);
    }
  });
});
