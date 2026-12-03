import { byLocale } from "@/shared/supabase/collect";
import type { Tables } from "@/shared/supabase/database.types";
import type {
  Artwork,
  ArtworkImage,
  ArtworkRecord,
  ArtworkTranslation,
  Download,
  ImageKind,
  ImageTranslation,
} from "../domain/artwork";
import type { Locale } from "@/shared/i18n/locale";

export type ImageRow = Pick<
  Tables<"images">,
  "id" | "kind" | "sort" | "variants" | "width" | "height"
> & {
  image_translations: Pick<
    Tables<"image_translations">,
    "locale" | "caption" | "alt"
  >[];
};

export type ArtworkRow = Tables<"artworks"> & {
  artwork_translations: Tables<"artwork_translations">[];
  images: ImageRow[];
};

export function toArtwork(row: Tables<"artworks">): Artwork {
  return {
    id: row.id,
    plateNo: row.plate_no,
    year: row.year,
    room: row.room,
    ratio: row.ratio,
    collectionId: row.collection_id,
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
    category: row.category,
    medium: row.medium,
    tools: row.tools,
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
  const translations: Partial<Record<Locale, ImageTranslation>> = {};
  for (const t of row.image_translations) {
    translations[t.locale] = { caption: t.caption, alt: t.alt };
  }
  return {
    id: row.id,
    kind: row.kind,
    sort: row.sort,
    variants: toVariants(row.variants),
    width: row.width,
    height: row.height,
    translations,
  };
}

const KIND_ORDER: readonly ImageKind[] = [
  "main",
  "process",
  "detail",
  "sketch",
];

/** Images in display order: by kind, then by sort. */
function sortImages(images: ArtworkImage[]): ArtworkImage[] {
  return [...images].sort(
    (a, b) =>
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      a.sort - b.sort,
  );
}

export function toArtworkRecord(row: ArtworkRow): ArtworkRecord {
  return {
    artwork: toArtwork(row),
    translations: byLocale(row.artwork_translations.map(toArtworkTranslation)),
    images: sortImages(row.images.map(toArtworkImage)),
  };
}

export function toDownload(
  row: Pick<Tables<"downloads">, "kind" | "path" | "enabled">,
): Download {
  return { kind: row.kind, path: row.path, enabled: row.enabled };
}
