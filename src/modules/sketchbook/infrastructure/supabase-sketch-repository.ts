import { byLocale } from "@/shared/supabase/collect";
import type { Tables } from "@/shared/supabase/database.types";
import type { DbClient } from "@/shared/supabase/types";
import type { SketchRecord } from "../domain/sketch";
import type { SketchRepository } from "../domain/sketch-repository";

type SketchRow = Tables<"sketches"> & {
  sketch_translations: Tables<"sketch_translations">[];
  images: Pick<Tables<"images">, "variants">[];
};

export function toSketchRecord(row: SketchRow): SketchRecord {
  const variants: Record<string, string> = {};
  const raw = row.images[0]?.variants;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [width, path] of Object.entries(raw)) {
      if (typeof path === "string") variants[width] = path;
    }
  }
  return {
    sketch: {
      id: row.id,
      ratio: row.ratio,
      room: row.room,
      tape: row.tape,
      sort: row.sort,
      published: row.published,
      createdAt: row.created_at,
    },
    translations: byLocale(
      row.sketch_translations.map((t) => ({
        locale: t.locale,
        caption: t.caption,
        alt: t.alt,
      })),
    ),
    variants,
  };
}

export function createSupabaseSketchRepository(db: DbClient): SketchRepository {
  return {
    async listPublished() {
      // Only the variants column of images: `original_path` stays private.
      const { data, error } = await db
        .from("sketches")
        .select("*, sketch_translations(*), images(variants)")
        .eq("published", true)
        .order("sort");
      if (error) throw error;
      return (data as unknown as SketchRow[]).map(toSketchRecord);
    },
  };
}
