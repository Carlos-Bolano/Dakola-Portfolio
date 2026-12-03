import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site-url";

describe("resolveSiteUrl", () => {
  it("prefers the explicit site URL", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://dakola.art/",
        VERCEL_PROJECT_PRODUCTION_URL: "dakola.vercel.app",
        VERCEL_URL: "dakola-abc.vercel.app",
      }),
    ).toBe("https://dakola.art");
  });

  it("falls back to the Vercel production URL, then the deployment URL", () => {
    expect(
      resolveSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "dakola.vercel.app",
        VERCEL_URL: "dakola-abc.vercel.app",
      }),
    ).toBe("https://dakola.vercel.app");
    expect(resolveSiteUrl({ VERCEL_URL: "dakola-abc.vercel.app" })).toBe(
      "https://dakola-abc.vercel.app",
    );
  });

  it("falls back to localhost", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("ignores blank values and keeps an explicit scheme", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "  ",
        VERCEL_PROJECT_PRODUCTION_URL: "",
        VERCEL_URL: "http://preview.test///",
      }),
    ).toBe("http://preview.test");
  });
});
