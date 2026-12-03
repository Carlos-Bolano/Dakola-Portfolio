import { describe, expect, it } from "vitest";
import { resolveSiteIdentity } from "./site-identity";

const fallback = { title: "DAKOLA", description: "Default description." };

describe("resolveSiteIdentity", () => {
  it("uses the title and description saved in the studio settings", () => {
    expect(
      resolveSiteIdentity(
        { siteTitle: "Little worlds", siteDescription: "Painted in gouache." },
        fallback,
      ),
    ).toEqual({ title: "Little worlds", description: "Painted in gouache." });
  });

  it("trims, and falls back per field when a value is empty", () => {
    expect(
      resolveSiteIdentity(
        { siteTitle: "  ", siteDescription: " Hi " },
        fallback,
      ),
    ).toEqual({ title: "DAKOLA", description: "Hi" });
    expect(
      resolveSiteIdentity({ siteTitle: "T", siteDescription: "" }, fallback),
    ).toEqual({ title: "T", description: "Default description." });
  });

  it("falls back entirely when the language has no settings", () => {
    expect(resolveSiteIdentity(undefined, fallback)).toEqual(fallback);
  });
});
