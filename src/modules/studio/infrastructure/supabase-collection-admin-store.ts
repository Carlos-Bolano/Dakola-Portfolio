import { byLocale } from "@/shared/supabase/collect";
import type { DbClient } from "@/shared/supabase/types";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import type { Room } from "@/shared/design-system/rooms";
import type { CollectionAdminStore } from "../application/admin-ports";
import { UniqueConflictError } from "../application/ports";
import type {
  StudioCollection,
  StudioCollectionArtwork,
} from "../domain/collection-admin-model";
import type {
  CollectionDraft,
  CollectionLocaleFields,
} from "../domain/collection-form";
import { smallestMainVariant } from "./supabase-studio-artwork-repository";

const UNIQUE_VIOLATION = "23505";

function rethrow(error: { code?: string }): never {
  if (error.code === UNIQUE_VIOLATION) throw new UniqueConflictError();
  throw error;
}

function translationRows(
  collectionId: string,
  translations: Record<Locale, CollectionLocaleFields>,
) {
  return LOCALES.map((locale) => ({
    collection_id: collectionId,
    locale,
    name: translations[locale].name,
    slug: translations[locale].slug,
    description: translations[locale].description,
  }));
}

/** Collection management with the artist session (RLS). */
export function createSupabaseCollectionAdminStore(
  db: DbClient,
): CollectionAdminStore {
  return {
    async exists(id) {
      const { data, error } = await db
        .from("collections")
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
    async slugOwner(locale, slug) {
      const { data, error } = await db
        .from("collection_translations")
        .select("collection_id")
        .eq("locale", locale)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data?.collection_id ?? null;
    },
    async artworkIdsOf(collectionId) {
      const { data, error } = await db
        .from("artworks")
        .select("id")
        .eq("collection_id", collectionId);
      if (error) throw error;
      return data.map((row) => row.id);
    },
    async hasEnglishName(collectionId) {
      const { data, error } = await db
        .from("collection_translations")
        .select("name")
        .eq("collection_id", collectionId)
        .eq("locale", "en")
        .maybeSingle();
      if (error) throw error;
      return (data?.name ?? "").trim() !== "";
    },
    async listIds() {
      const { data, error } = await db
        .from("collections")
        .select("id")
        .order("display_order")
        .order("created_at");
      if (error) throw error;
      return data.map((row) => row.id);
    },
    async nextDisplayOrder() {
      const { data, error } = await db
        .from("collections")
        .select("display_order")
        .order("display_order", { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data[0]?.display_order ?? -1) + 1;
    },
    async create({ draft, displayOrder }) {
      const { data, error } = await db
        .from("collections")
        .insert({
          room: draft.room,
          cover_artwork_id: draft.coverArtworkId,
          display_order: displayOrder,
          published: false,
        })
        .select("id")
        .single();
      if (error) rethrow(error);
      const id = data.id;
      const inserted = await db
        .from("collection_translations")
        .insert(translationRows(id, draft.translations));
      if (inserted.error) {
        // No half-made collection: undo the row, then report the real problem.
        await db.from("collections").delete().eq("id", id);
        rethrow(inserted.error);
      }
      return id;
    },
    async update(id, draft: CollectionDraft) {
      const updated = await db
        .from("collections")
        .update({ room: draft.room, cover_artwork_id: draft.coverArtworkId })
        .eq("id", id);
      if (updated.error) rethrow(updated.error);
      const upserted = await db
        .from("collection_translations")
        .upsert(translationRows(id, draft.translations), {
          onConflict: "collection_id,locale",
        });
      if (upserted.error) rethrow(upserted.error);
    },
    async setDisplayOrder(updates) {
      const results = await Promise.all(
        updates.map(({ id, sort }) =>
          db.from("collections").update({ display_order: sort }).eq("id", id),
        ),
      );
      for (const { error } of results) if (error) throw error;
    },
    async setPublished(id, published) {
      const { error } = await db
        .from("collections")
        .update({ published })
        .eq("id", id);
      if (error) throw error;
    },
    async remove(id) {
      const { data, error } = await db
        .from("collections")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
  };
}

interface CollectionRow {
  id: string;
  display_order: number;
  room: Room;
  cover_artwork_id: string | null;
  published: boolean;
  collection_translations: {
    locale: Locale;
    name: string;
    slug: string;
    description: string;
  }[];
  artworks: {
    id: string;
    artwork_translations: { locale: Locale; title: string }[];
    images: { kind: string; variants: unknown }[];
  }[];
}

/** Every collection in display order, with its artworks, for the studio. */
export async function listCollectionsForStudio(
  db: DbClient,
): Promise<StudioCollection[]> {
  const { data, error } = await db
    .from("collections")
    .select(
      "id, display_order, room, cover_artwork_id, published, collection_translations(locale, name, slug, description), artworks!artworks_collection_id_fkey(id, artwork_translations(locale, title), images(kind, variants))",
    )
    .order("display_order")
    .order("created_at");
  if (error) throw error;

  return (data as unknown as CollectionRow[]).map((row) => {
    const translations = byLocale(row.collection_translations);
    const text = (locale: Locale): CollectionLocaleFields => {
      const t = translations[locale];
      return {
        name: t?.name ?? "",
        slug: t?.slug ?? "",
        description: t?.description ?? "",
      };
    };
    const artworks = row.artworks.map((artwork): StudioCollectionArtwork => {
      const titles = byLocale(artwork.artwork_translations);
      return {
        id: artwork.id,
        title: titles.en?.title || titles.es?.title || "",
        thumbnailPath: smallestMainVariant(artwork.images),
      };
    });
    return {
      id: row.id,
      displayOrder: row.display_order,
      room: row.room,
      coverArtworkId: row.cover_artwork_id,
      published: row.published,
      artworkCount: artworks.length,
      texts: { en: text("en"), es: text("es") },
      artworks,
    };
  });
}
