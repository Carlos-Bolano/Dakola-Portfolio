import type { Locale } from "@/shared/i18n/locale";
import type { DbClient } from "@/shared/supabase/types";
import type { ArtworkDetail, ArtworkRecord } from "../domain/artwork";
import type { ArtworkRepository } from "../domain/artwork-repository";
import { findNeighbors } from "../domain/neighbors";
import {
  toArtworkRecord,
  toDownload,
  type ArtworkRow,
} from "./artwork-mappers";

// Explicit image columns: `original_path` is never exposed to the public client.
const SELECT =
  "*, artwork_translations(*), images(id, kind, sort, variants, width, height, image_translations(locale, caption, alt))";

export function createSupabaseArtworkRepository(
  db: DbClient,
): ArtworkRepository {
  async function listPublished(): Promise<ArtworkRecord[]> {
    const { data, error } = await db
      .from("artworks")
      .select(SELECT)
      .eq("status", "published")
      .order("sort")
      .order("plate_no");
    if (error) throw error;
    return (data as unknown as ArtworkRow[]).map(toArtworkRecord);
  }

  return {
    listPublished,
    async listPublishedByCollection(collectionId) {
      const { data, error } = await db
        .from("artworks")
        .select(SELECT)
        .eq("status", "published")
        .eq("collection_id", collectionId)
        .order("sort")
        .order("plate_no");
      if (error) throw error;
      return (data as unknown as ArtworkRow[]).map(toArtworkRecord);
    },
    async findPublishedBySlug(
      locale: Locale,
      slug: string,
    ): Promise<ArtworkDetail | null> {
      const { data: match, error: matchError } = await db
        .from("artwork_translations")
        .select("artwork_id")
        .eq("locale", locale)
        .eq("slug", slug)
        .maybeSingle();
      if (matchError) throw matchError;
      if (!match) return null;

      // The published list is small; neighbors wrap around it in sort order.
      const all = await listPublished();
      const record = all.find((r) => r.artwork.id === match.artwork_id);
      if (!record) return null;

      // RLS returns only enabled rows of artworks with downloads switched on.
      const { data: downloads, error: downloadsError } = await db
        .from("downloads")
        .select("kind, path, enabled")
        .eq("artwork_id", record.artwork.id);
      if (downloadsError) throw downloadsError;

      return {
        ...record,
        downloads: downloads.map(toDownload),
        ...findNeighbors(all, record.artwork.id),
      };
    },
  };
}
