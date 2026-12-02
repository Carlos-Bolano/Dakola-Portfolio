import { byLocale } from "@/shared/supabase/collect";
import type { Tables } from "@/shared/supabase/database.types";
import type {
  Artwork,
  ArtworkImage,
  ArtworkRecord,
  ArtworkTranslation,
} from "../domain/artwork";

export type ArtworkRow = Tables<"artworks"> & {
  artwork_translations: Tables<"artwork_translations">[];
};

export type ImageRow = Pick<
  Tables<"images">,
  "id" | "kind" | "sort" | "variants" | "width" | "height"
>;

export function toArtwork(row: Tables<"artworks">): Artwork {
  return {
    id: row.id,
    plateNo: row.plate_no,
    year: row.year,
    room: row.room,
    ratio: row.ratio,
    collectionId: row.collection_id,
    category: row.category,
    medium: row.medium,
    tools: row.tools,
    dimensions: row.dimensions,
    status: row.status,
    showProcess: row.show_process,
    showInspiration: row.show_inspiration,
    showArtistNote: row.show_artist_note,
    downloadsEnabled: row.downloads_enabled,
    sort: row.sort,
    publishedAt: row.published_at,
  };
}

export function toArtworkTranslation(
  row: Tables<"artwork_translations">,
): ArtworkTranslation {
  return {
    locale: row.locale,
    title: row.title,
    slug: row.slug,
    description: row.description,
    story: row.story,
    inspiration: row.inspiration,
    artistNote: row.artist_note,
    alt: row.alt,
  };
}

export function toArtworkRecord(row: ArtworkRow): ArtworkRecord {
  return {
    artwork: toArtwork(row),
    translations: byLocale(row.artwork_translations.map(toArtworkTranslation)),
  };
}

/** Image variants are a jsonb object of width to public path; ignore anything else. */
export function toVariants(value: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [width, path] of Object.entries(value)) {
      if (typeof path === "string") result[width] = path;
    }
  }
  return result;
}

export function toArtworkImage(row: ImageRow): ArtworkImage {
  return {
    id: row.id,
    kind: row.kind,
    sort: row.sort,
    variants: toVariants(row.variants),
    width: row.width,
    height: row.height,
  };
}
