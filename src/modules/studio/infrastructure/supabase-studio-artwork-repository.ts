import { byLocale } from "@/shared/supabase/collect";
import type { DbClient } from "@/shared/supabase/types";
import type {
  ArtworkListSource,
  CollectionNames,
} from "../domain/artwork-list";
import { buildDeletePlan } from "../domain/delete-plan";

/** Smallest variant of the main image, used as the list thumbnail. */
export function smallestMainVariant(
  images: readonly { kind: string; variants: unknown }[],
): string | null {
  for (const image of images) {
    if (image.kind !== "main" || typeof image.variants !== "object") continue;
    const entries = Object.entries(image.variants ?? {})
      .map(([width, path]) => ({ width: Number(width), path }))
      .filter(
        (e): e is { width: number; path: string } =>
          Number.isInteger(e.width) &&
          typeof e.path === "string" &&
          e.path.trim() !== "",
      )
      .sort((a, b) => a.width - b.width);
    if (entries[0]) return entries[0].path;
  }
  return null;
}

/** Every artwork, drafts included, in public order. Needs the artist's session (RLS). */
export async function listArtworksForStudio(db: DbClient): Promise<{
  artworks: ArtworkListSource[];
  collectionNames: CollectionNames;
}> {
  const [artworksResult, collectionsResult] = await Promise.all([
    db
      .from("artworks")
      .select(
        "id, plate_no, year, room, status, collection_id, artwork_translations(locale, title, slug, description, story), images(kind, variants)",
      )
      .order("sort")
      .order("plate_no"),
    db.from("collection_translations").select("collection_id, locale, name"),
  ]);
  if (artworksResult.error) throw artworksResult.error;
  if (collectionsResult.error) throw collectionsResult.error;

  const names = new Map<string, Partial<Record<"en" | "es", string>>>();
  for (const row of collectionsResult.data) {
    names.set(row.collection_id, {
      ...names.get(row.collection_id),
      [row.locale]: row.name,
    });
  }

  const artworks = artworksResult.data.map((row): ArtworkListSource => {
    const translations = byLocale(row.artwork_translations);
    return {
      id: row.id,
      plateNo: row.plate_no,
      year: row.year,
      room: row.room,
      status: row.status,
      collectionId: row.collection_id,
      thumbnailPath: smallestMainVariant(row.images),
      translations: Object.fromEntries(
        Object.entries(translations).map(([locale, t]) => [
          locale,
          {
            title: t.title,
            slug: t.slug,
            description: t.description,
            story: t.story,
          },
        ]),
      ),
    };
  });

  return { artworks, collectionNames: names };
}

/**
 * Deletes an artwork (translations, images and downloads cascade) and then its
 * files. Returns false when nothing was deleted (unknown id, or RLS said no).
 * The row goes first: a failed file cleanup leaves orphans, never a broken page.
 */
export async function deleteArtworkWithFiles(
  db: DbClient,
  artworkId: string,
): Promise<boolean> {
  const [images, downloads] = await Promise.all([
    db
      .from("images")
      .select("original_path, variants")
      .eq("artwork_id", artworkId),
    db.from("downloads").select("path").eq("artwork_id", artworkId),
  ]);
  if (images.error) throw images.error;
  if (downloads.error) throw downloads.error;
  const plan = buildDeletePlan({
    images: images.data,
    downloads: downloads.data,
  });

  const { data, error } = await db
    .from("artworks")
    .delete()
    .eq("id", artworkId)
    .select("id");
  if (error) throw error;
  if (data.length === 0) return false;

  for (const [bucket, paths] of [
    ["originals", plan.originals],
    ["media", plan.media],
  ] as const) {
    if (paths.length === 0) continue;
    const removal = await db.storage.from(bucket).remove([...paths]);
    if (removal.error) {
      console.error(`Could not remove files from "${bucket}" after delete.`);
    }
  }
  return true;
}
