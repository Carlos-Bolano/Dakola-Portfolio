import type { Locale } from "@/shared/i18n/locale";
import type { DbClient } from "@/shared/supabase/types";
import type { ArtworkDetail, ArtworkRecord } from "../domain/artwork";
import type { ArtworkRepository } from "../domain/artwork-repository";
import { findNeighbors } from "../domain/neighbors";
import {
  toArtworkImage,
  toArtworkRecord,
  type ArtworkRow,
  type ImageRow,
} from "./artwork-mappers";

// Explicit columns: `original_path` is never exposed to the public client.
const IMAGE_COLUMNS = "id, kind, sort, variants, width, height";

export function createSupabaseArtworkRepository(
  db: DbClient,
): ArtworkRepository {
  async function listPublished(): Promise<ArtworkRecord[]> {
    const { data, error } = await db
      .from("artworks")
      .select("*, artwork_translations(*)")
      .eq("status", "published")
      .order("sort")
      .order("plate_no");
    if (error) throw error;
    return (data as ArtworkRow[]).map(toArtworkRecord);
  }

  return {
    listPublished,

    async listPublishedByCollection(collectionId) {
      const { data, error } = await db
        .from("artworks")
        .select("*, artwork_translations(*)")
        .eq("status", "published")
        .eq("collection_id", collectionId)
        .order("sort")
        .order("plate_no");
      if (error) throw error;
      return (data as ArtworkRow[]).map(toArtworkRecord);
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

      const { data: images, error: imagesError } = await db
        .from("images")
        .select(IMAGE_COLUMNS)
        .eq("artwork_id", record.artwork.id)
        .order("kind")
        .order("sort");
      if (imagesError) throw imagesError;

      return {
        ...record,
        images: (images as ImageRow[]).map(toArtworkImage),
        ...findNeighbors(all, record.artwork.id),
      };
    },
  };
}
