import { byLocale } from "@/shared/supabase/collect";
import type { Tables } from "@/shared/supabase/database.types";
import type { DbClient } from "@/shared/supabase/types";
import type { CollectionRecord } from "../domain/collection";
import type { CollectionRepository } from "../domain/collection-repository";

type CollectionRow = Tables<"collections"> & {
  collection_translations: Tables<"collection_translations">[];
  // Embedded count; RLS limits it to published artworks.
  artworks: { count: number }[];
};

const SELECT =
  "*, collection_translations(*), artworks!artworks_collection_id_fkey(count)";

export function toCollectionRecord(row: CollectionRow): CollectionRecord {
  return {
    collection: {
      id: row.id,
      displayOrder: row.display_order,
      coverArtworkId: row.cover_artwork_id,
      room: row.room,
      published: row.published,
    },
    translations: byLocale(
      row.collection_translations.map((t) => ({
        locale: t.locale,
        name: t.name,
        slug: t.slug,
        description: t.description,
      })),
    ),
    artworkCount: row.artworks[0]?.count ?? 0,
  };
}

export function createSupabaseCollectionRepository(
  db: DbClient,
): CollectionRepository {
  return {
    async listPublished() {
      const { data, error } = await db
        .from("collections")
        .select(SELECT)
        .eq("published", true)
        .order("display_order");
      if (error) throw error;
      return (data as unknown as CollectionRow[]).map(toCollectionRecord);
    },

    async findPublishedBySlug(locale, slug) {
      const { data: match, error: matchError } = await db
        .from("collection_translations")
        .select("collection_id")
        .eq("locale", locale)
        .eq("slug", slug)
        .maybeSingle();
      if (matchError) throw matchError;
      if (!match) return null;

      const { data, error } = await db
        .from("collections")
        .select(SELECT)
        .eq("id", match.collection_id)
        .eq("published", true)
        .maybeSingle();
      if (error) throw error;
      return data ? toCollectionRecord(data as unknown as CollectionRow) : null;
    },
  };
}
