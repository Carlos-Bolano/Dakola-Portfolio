import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/shared/seo/site-url";

/** The studio, internal APIs and dev pages are never for crawlers. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio", "/api", "/dev"],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
