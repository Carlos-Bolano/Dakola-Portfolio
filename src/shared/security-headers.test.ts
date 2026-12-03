import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

async function headersFor(source: string) {
  const rules = (await nextConfig.headers?.()) ?? [];
  const found = rules.find((rule) => rule.source === source);
  return Object.fromEntries(
    (found?.headers ?? []).map((h) => [h.key, h.value]),
  );
}

describe("response headers", () => {
  it("sets baseline security headers on every route", async () => {
    const headers = await headersFor("/:path*");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  it("does not add a full CSP (it would break Next inline scripts)", async () => {
    const headers = await headersFor("/:path*");
    expect(headers["Content-Security-Policy"]).toBeUndefined();
  });

  it("keeps the studio private: noindex and no-store", async () => {
    const headers = await headersFor("/studio/:path*");
    expect(headers["X-Robots-Tag"]).toBe("noindex, nofollow, noarchive");
    expect(headers["Cache-Control"]).toBe("private, no-store");
  });
});
