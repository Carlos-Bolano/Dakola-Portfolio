import { describe, expect, it } from "vitest";
import { isBlank, resolveFields } from "./fallback";

const FIELDS = ["title", "description", "story"] as const;

describe("isBlank", () => {
  it("treats null, undefined, empty and whitespace-only as blank", () => {
    expect(isBlank(null)).toBe(true);
    expect(isBlank(undefined)).toBe(true);
    expect(isBlank("")).toBe(true);
    expect(isBlank("  \n\t")).toBe(true);
    expect(isBlank("a")).toBe(false);
  });
});

describe("resolveFields", () => {
  it("uses the requested locale when every field is filled", () => {
    const result = resolveFields(
      "es",
      {
        en: { title: "Frog", description: "d", story: "s" },
        es: { title: "Rana", description: "dd", story: "ss" },
      },
      FIELDS,
    );
    expect(result.values).toEqual({
      title: "Rana",
      description: "dd",
      story: "ss",
    });
    expect(result.borrowed).toEqual({});
    expect(result.borrowedFields).toEqual([]);
  });

  it("borrows an empty field from the other locale and flags it", () => {
    const result = resolveFields(
      "es",
      {
        en: { title: "Pumpkin Nap", description: "d", story: "A story" },
        es: { title: "Siesta de calabaza", description: "", story: "   " },
      },
      FIELDS,
    );
    expect(result.values).toEqual({
      title: "Siesta de calabaza",
      description: "d",
      story: "A story",
    });
    expect(result.borrowed).toEqual({ description: "en", story: "en" });
    expect(result.borrowedFields).toEqual(["description", "story"]);
  });

  it("borrows from es when en is requested and incomplete", () => {
    const result = resolveFields(
      "en",
      {
        en: { title: "", description: "d" },
        es: { title: "Rana", description: "dd" },
      },
      ["title", "description"],
    );
    expect(result.values.title).toBe("Rana");
    expect(result.borrowed).toEqual({ title: "es" });
  });

  it("borrows when the requested locale has no translation at all", () => {
    const result = resolveFields("es", { en: { title: "Frog" } }, ["title"]);
    expect(result.values.title).toBe("Frog");
    expect(result.borrowed).toEqual({ title: "en" });
  });

  it("returns an empty string and no flag when both locales are blank", () => {
    const result = resolveFields(
      "en",
      { en: { title: null }, es: { title: " " } },
      ["title"],
    );
    expect(result.values.title).toBe("");
    expect(result.borrowed).toEqual({});
    expect(result.borrowedFields).toEqual([]);
  });

  it("does not trim values it keeps", () => {
    const result = resolveFields("en", { en: { title: " Frog " } }, ["title"]);
    expect(result.values.title).toBe(" Frog ");
  });
});
