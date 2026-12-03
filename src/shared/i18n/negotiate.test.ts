import { describe, expect, it } from "vitest";
import {
  decidedLocale,
  localeFromPathname,
  negotiateLocale,
  parseAcceptLanguage,
} from "./negotiate";

describe("parseAcceptLanguage", () => {
  it("orders tags by quality and drops q=0", () => {
    expect(parseAcceptLanguage("en;q=0.5, es-MX;q=0.9, fr;q=0, de")).toEqual([
      "de",
      "es-mx",
      "en",
    ]);
  });

  it("returns an empty list for a missing or empty header", () => {
    expect(parseAcceptLanguage(null)).toEqual([]);
    expect(parseAcceptLanguage("")).toEqual([]);
  });
});

describe("negotiateLocale", () => {
  const base = {
    cookie: undefined,
    acceptLanguage: null,
    fallback: "en",
  } as const;

  it("prefers a valid remembered cookie over Accept-Language", () => {
    expect(
      negotiateLocale({ ...base, cookie: "es", acceptLanguage: "en-US,en" }),
    ).toBe("es");
  });

  it("ignores an invalid cookie", () => {
    expect(
      negotiateLocale({ ...base, cookie: "fr", acceptLanguage: "es" }),
    ).toBe("es");
  });

  it("matches a regional Accept-Language tag to its language", () => {
    expect(negotiateLocale({ ...base, acceptLanguage: "es-AR,es;q=0.9" })).toBe(
      "es",
    );
  });

  it("uses the highest-quality supported language", () => {
    expect(
      negotiateLocale({ ...base, acceptLanguage: "fr,en;q=0.4,es;q=0.8" }),
    ).toBe("es");
  });

  it("falls back when nothing matches", () => {
    expect(negotiateLocale({ ...base, acceptLanguage: "fr,de" })).toBe("en");
    expect(
      negotiateLocale({ ...base, acceptLanguage: "fr", fallback: "es" }),
    ).toBe("es");
  });
});

describe("localeFromPathname", () => {
  it("reads the locale prefix", () => {
    expect(localeFromPathname("/es/colecciones")).toBe("es");
    expect(localeFromPathname("/en")).toBe("en");
  });

  it("returns null without a valid locale prefix", () => {
    expect(localeFromPathname("/")).toBeNull();
    expect(localeFromPathname("/fr/about")).toBeNull();
    expect(localeFromPathname("/english")).toBeNull();
  });
});

describe("decidedLocale", () => {
  it("is the remembered cookie when valid", () => {
    expect(decidedLocale({ cookie: "es", acceptLanguage: "en" })).toBe("es");
  });

  it("is the first Accept-Language match", () => {
    expect(
      decidedLocale({ cookie: undefined, acceptLanguage: "fr, es-MX" }),
    ).toBe("es");
  });

  it("is null when neither the cookie nor the browser decides, so the site default applies", () => {
    expect(
      decidedLocale({ cookie: undefined, acceptLanguage: "fr-FR" }),
    ).toBeNull();
    expect(decidedLocale({ cookie: "xx", acceptLanguage: null })).toBeNull();
    expect(
      decidedLocale({ cookie: undefined, acceptLanguage: "*" }),
    ).toBeNull();
  });
});
