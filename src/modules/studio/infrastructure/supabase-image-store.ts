import type { DbClient } from "@/shared/supabase/types";
import type { ImageStore } from "../application/ports";

function asVariants(value: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (typeof value === "object" && value !== null) {
    for (const [width, path] of Object.entries(value)) {
      if (typeof path === "string") result[width] = path;
    }
  }
  return result;
}

/** Image and download rows, written with the artist session (RLS). */
export function createSupabaseImageStore(db: DbClient): ImageStore {
  return {
    async artworkExists(artworkId) {
      const { data, error } = await db
        .from("artworks")
        .select("id")
        .eq("id", artworkId)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
    async downloadsEnabled(artworkId) {
      const { data, error } = await db
        .from("artworks")
        .select("downloads_enabled")
        .eq("id", artworkId)
        .maybeSingle();
      if (error) throw error;
      return data?.downloads_enabled ?? false;
    },
    async listImages(artworkId) {
      const { data, error } = await db
        .from("images")
        .select("id, kind, sort, original_path, variants")
        .eq("artwork_id", artworkId)
        .order("kind")
        .order("sort");
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        kind: row.kind,
        sort: row.sort,
        originalPath: row.original_path,
        variants: asVariants(row.variants),
      }));
    },
    async insertImage(row) {
      const { error } = await db.from("images").insert({
        id: row.id,
        artwork_id: row.artworkId,
        kind: row.kind,
        sort: row.sort,
        original_path: row.originalPath,
        variants: row.variants,
        width: row.width,
        height: row.height,
      });
      if (error) throw error;
    },
    async deleteImage(imageId) {
      const { data, error } = await db
        .from("images")
        .delete()
        .eq("id", imageId)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
    async setSort(updates) {
      const results = await Promise.all(
        updates.map(({ id, sort }) =>
          db.from("images").update({ sort }).eq("id", id),
        ),
      );
      for (const { error } of results) if (error) throw error;
    },
    async setRatio(artworkId, ratio) {
      const { error } = await db
        .from("artworks")
        .update({ ratio })
        .eq("id", artworkId);
      if (error) throw error;
    },
    async listDownloads(artworkId) {
      const { data, error } = await db
        .from("downloads")
        .select("kind, path")
        .eq("artwork_id", artworkId);
      if (error) throw error;
      return data;
    },
    async upsertDownloads(artworkId, rows) {
      const { error } = await db.from("downloads").upsert(
        rows.map((row) => ({
          artwork_id: artworkId,
          kind: row.kind,
          path: row.path,
          enabled: true,
        })),
        { onConflict: "artwork_id,kind" },
      );
      if (error) throw error;
    },
    async deleteDownloads(artworkId) {
      const { error } = await db
        .from("downloads")
        .delete()
        .eq("artwork_id", artworkId);
      if (error) throw error;
    },
  };
}
