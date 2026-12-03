import { describe, expect, it } from "vitest";
import { resolveStudioLocale } from "./studio-locale";

describe("resolveStudioLocale", () => {
  it("prefers the saved cookie", () => {
    expect(
      resolveStudioLocale({ cookie: "es", acceptLanguage: "en-US,en" }),
    ).toBe("es");
  });

  it("falls back to the browser language", () => {
    expect(
      resolveStudioLocale({
        cookie: undefined,
        acceptLanguage: "es-MX,es;q=0.9",
      }),
    ).toBe("es");
  });

  it("ignores an unknown cookie value", () => {
    expect(resolveStudioLocale({ cookie: "fr", acceptLanguage: "es" })).toBe(
      "es",
    );
  });

  it("defaults to English when nothing decides", () => {
    expect(
      resolveStudioLocale({ cookie: undefined, acceptLanguage: "fr" }),
    ).toBe("en");
    expect(
      resolveStudioLocale({ cookie: undefined, acceptLanguage: null }),
    ).toBe("en");
  });
});
