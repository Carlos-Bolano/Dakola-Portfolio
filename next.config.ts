import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The social cards read the project fonts from disk at request time.
  outputFileTracingIncludes: {
    "/**/opengraph-image": [
      "./node_modules/@fontsource/*/files/*-latin-*.woff",
    ],
    "/**/twitter-image": ["./node_modules/@fontsource/*/files/*-latin-*.woff"],
  },
  async headers() {
    return [
      {
        // Baseline hardening for every route. No full CSP on purpose: Next injects
        // inline scripts and a strict policy would need nonces.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // The studio is private: never indexed, never stored by shared caches.
        source: "/studio/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
