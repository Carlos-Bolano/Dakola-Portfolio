import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { slugsOf } from "@/modules/artworks/ui/artwork-ui";
import {
  listPublishedArtworks,
  listPublishedCollections,
  listPublishedSketches,
} from "@/shared/data/public-queries";
import { buildSitemapEntries } from "@/shared/seo/sitemap-entries";
import { getSiteUrl } from "@/shared/seo/site-url";

/**
 * Published content only, in both languages, with hreflang alternates. It reads
 * the same tagged caches as the pages, so publishing refreshes it too.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const [artworks, collections, sketches] = await Promise.all([
    listPublishedArtworks(),
    listPublishedCollections(),
    listPublishedSketches(),
  ]);
  return buildSitemapEntries(getSiteUrl(), {
    artworks: artworks.map((a) => ({
      slugs: slugsOf(a.translations),
      lastModified: a.artwork.publishedAt,
    })),
    collections: collections.map((c) => ({
      slugs: slugsOf(c.translations),
      lastModified: null,
    })),
    hasSketches: sketches.length > 0,
  });
}
