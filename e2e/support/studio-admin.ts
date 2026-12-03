import { createClient } from "@supabase/supabase-js";
import { localSupabase } from "./local-supabase";

/** Service-role access for creating and cleaning up throwaway artworks in tests. */
function admin() {
  const { url, serviceRoleKey } = localSupabase();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface Throwaway {
  id: string;
  slugEn: string;
  slugEs: string;
  originalPath: string;
  mediaPath: string;
}

/**
 * A published artwork with both languages, a main image and one file in each
 * storage bucket, so the delete flow has rows and files to clean up.
 */
export async function createThrowawayArtwork(): Promise<Throwaway> {
  const db = admin();
  const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const slugEn = `e2e-throwaway-${tag}`;
  const slugEs = `e2e-desechable-${tag}`;

  const { data: artwork, error } = await db
    .from("artworks")
    .insert({ room: "sage", status: "published", year: 2026, sort: 999 })
    .select("id")
    .single();
  if (error) throw error;
  const id = artwork.id;

  const translations = await db.from("artwork_translations").insert([
    {
      artwork_id: id,
      locale: "en",
      title: "E2E Throwaway",
      slug: slugEn,
      description: "A test artwork.",
      story: "Created and deleted by a test.",
    },
    {
      artwork_id: id,
      locale: "es",
      title: "E2E Desechable",
      slug: slugEs,
      description: "Una obra de prueba.",
      story: "Creada y eliminada por una prueba.",
    },
  ]);
  if (translations.error) throw translations.error;

  const originalPath = `e2e/${id}/original.png`;
  const mediaPath = `e2e/${id}/main-480.webp`;
  for (const [bucket, path] of [
    ["originals", originalPath],
    ["media", mediaPath],
  ] as const) {
    const upload = await db.storage
      .from(bucket)
      .upload(path, new Blob(["e2e"]), { contentType: "image/png" });
    if (upload.error) throw upload.error;
  }
  const image = await db.from("images").insert({
    artwork_id: id,
    kind: "main",
    original_path: originalPath,
    variants: { "480": mediaPath },
    width: 480,
    height: 640,
  });
  if (image.error) throw image.error;

  return { id, slugEn, slugEs, originalPath, mediaPath };
}

export async function artworkExists(id: string): Promise<boolean> {
  const { data, error } = await admin()
    .from("artworks")
    .select("id")
    .eq("id", id);
  if (error) throw error;
  return data.length > 0;
}

export async function storageObjectExists(
  bucket: "originals" | "media",
  path: string,
): Promise<boolean> {
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data, error } = await admin().storage.from(bucket).list(folder);
  if (error) throw error;
  return data.some((object) => object.name === name);
}

/** Removes whatever is left of a throwaway artwork (safe to call after a delete). */
export async function cleanupThrowaway(throwaway: Throwaway): Promise<void> {
  const db = admin();
  await db.from("artworks").delete().eq("id", throwaway.id);
  await db.storage.from("originals").remove([throwaway.originalPath]);
  await db.storage.from("media").remove([throwaway.mediaPath]);
}

/** The artwork with this English slug, or null. */
export async function artworkByEnglishSlug(
  slug: string,
): Promise<{ id: string } | null> {
  const { data, error } = await admin()
    .from("artwork_translations")
    .select("artwork_id")
    .eq("locale", "en")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? { id: data.artwork_id } : null;
}

export async function artworkRow(id: string) {
  const { data, error } = await admin()
    .from("artworks")
    .select(
      "id, plate_no, status, ratio, downloads_enabled, show_process, published_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function imageRows(artworkId: string) {
  const { data, error } = await admin()
    .from("images")
    .select("id, kind, sort, original_path, variants, width, height")
    .eq("artwork_id", artworkId)
    .order("kind")
    .order("sort");
  if (error) throw error;
  return data;
}

export async function downloadRows(artworkId: string) {
  const { data, error } = await admin()
    .from("downloads")
    .select("kind, path")
    .eq("artwork_id", artworkId)
    .order("kind");
  if (error) throw error;
  return data;
}

/** Every file path under a folder of a bucket, recursively. */
export async function listStorageFiles(
  bucket: "originals" | "media",
  folder: string,
): Promise<string[]> {
  const storage = admin().storage.from(bucket);
  const { data, error } = await storage.list(folder);
  if (error) throw error;
  const paths: string[] = [];
  for (const entry of data) {
    const path = `${folder}/${entry.name}`;
    // Folders come back without an id.
    if (entry.id) paths.push(path);
    else paths.push(...(await listStorageFiles(bucket, path)));
  }
  return paths;
}

/** Deletes an artwork (rows cascade) and everything stored for it. */
export async function purgeArtwork(artworkId: string): Promise<void> {
  const db = admin();
  await db.from("artworks").delete().eq("id", artworkId);
  for (const bucket of ["originals", "media"] as const) {
    const files = await listStorageFiles(bucket, `artworks/${artworkId}`);
    if (files.length > 0) await db.storage.from(bucket).remove(files);
  }
}

/** Public URL of a file in the media bucket (for fetching what visitors fetch). */
export function publicMediaUrl(path: string): string {
  return `${localSupabase().url}/storage/v1/object/public/media/${path}`;
}
