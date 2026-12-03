import { describe, expect, it } from "vitest";
import { parseEntityPath } from "./entity-route";

describe("parseEntityPath", () => {
  it.each([
    ["/en/artwork/frog", { locale: "en", entity: "artwork", slug: "frog" }],
    ["/es/obra/rana", { locale: "es", entity: "artwork", slug: "rana" }],
    [
      "/en/collections/hats",
      { locale: "en", entity: "collection", slug: "hats" },
    ],
    [
      "/es/colecciones/noche",
      { locale: "es", entity: "collection", slug: "noche" },
    ],
    ["/es/obra/a%20b/", { locale: "es", entity: "artwork", slug: "a b" }],
  ])("reads %s", (pathname, expected) => {
    expect(parseEntityPath(pathname)).toEqual(expected);
  });

  it.each([
    "/en",
    "/en/artwork",
    "/en/obra/frog",
    "/es/artwork/frog",
    "/fr/artwork/frog",
    "/en/artwork/frog/extra",
    "/en/collections",
    "/en/about",
    "/studio/artwork/x",
  ])("ignores %s", (pathname) => {
    expect(parseEntityPath(pathname)).toBeNull();
  });
});
