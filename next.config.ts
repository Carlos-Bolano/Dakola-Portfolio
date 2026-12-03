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
