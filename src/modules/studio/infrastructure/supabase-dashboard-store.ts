import { byLocale } from "@/shared/supabase/collect";
import type { DbClient } from "@/shared/supabase/types";
import type {
  DashboardArtwork,
  DashboardCollection,
} from "../domain/dashboard";
import { smallestMainVariant } from "./supabase-studio-artwork-repository";

/**
 * What the dashboard and analytics need to name things: every artwork (drafts
 * included) and every collection, with the artist session (RLS).
 */
export async function loadDashboardSource(db: DbClient): Promise<{
  artworks: DashboardArtwork[];
  collections: DashboardCollection[];
}> {
  const [artworks, collections] = await Promise.all([
    db
      .from("artworks")
      .select(
        "id, room, status, created_at, published_at, artwork_translations(locale, title, description, story), images(kind, variants)",
      ),
    db
      .from("collections")
      .select(
        "id, published, created_at, collection_translations(locale, name)",
      ),
  ]);
  if (artworks.error) throw artworks.error;
  if (collections.error) throw collections.error;

  return {
    artworks: artworks.data.map((row) => ({
      id: row.id,
      status: row.status,
      room: row.room,
      createdAt: row.created_at,
      publishedAt: row.published_at,
      thumbnailPath: smallestMainVariant(row.images),
      translations: Object.fromEntries(
        Object.entries(byLocale(row.artwork_translations)).map(([l, t]) => [
          l,
          { title: t.title, description: t.description, story: t.story },
        ]),
      ),
    })),
    collections: collections.data.map((row) => ({
      id: row.id,
      published: row.published,
      createdAt: row.created_at,
      names: Object.fromEntries(
        row.collection_translations.map((t) => [t.locale, t.name]),
      ),
    })),
  };
}
