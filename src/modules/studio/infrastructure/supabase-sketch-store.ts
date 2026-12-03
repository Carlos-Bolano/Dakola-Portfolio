import { byLocale } from "@/shared/supabase/collect";
import type { DbClient } from "@/shared/supabase/types";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import type { SketchStore } from "../application/admin-ports";
import type { StudioSketch } from "../domain/sketch-admin-model";
import type { SketchTextsByLocale } from "../domain/sketch-form";

function translationRows(sketchId: string, texts: SketchTextsByLocale) {
  return LOCALES.map((locale) => ({
    sketch_id: sketchId,
    locale,
    caption: texts[locale].caption,
    alt: texts[locale].alt,
  }));
}

/** Sketchbook rows with the artist session (RLS). */
export function createSupabaseSketchStore(db: DbClient): SketchStore {
  return {
    async exists(id) {
      const { data, error } = await db
        .from("sketches")
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
    async nextSort() {
      const { data, error } = await db
        .from("sketches")
        .select("sort")
        .order("sort", { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data[0]?.sort ?? -1) + 1;
    },
    async listIds() {
      const { data, error } = await db
        .from("sketches")
        .select("id")
        .order("sort")
        .order("created_at");
      if (error) throw error;
      return data.map((row) => row.id);
    },
    async create({ id, ratio, room, sort, published, texts, image }) {
      const { error } = await db
        .from("sketches")
        .insert({ id, ratio, room, sort, published, tape: false });
      if (error) throw error;
      try {
        const translations = await db
          .from("sketch_translations")
          .insert(translationRows(id, texts));
        if (translations.error) throw translations.error;
        const inserted = await db.from("images").insert({
          id: image.id,
          sketch_id: id,
          kind: "sketch",
          sort: 0,
          original_path: image.originalPath,
          variants: image.variants,
          width: image.width,
          height: image.height,
        });
        if (inserted.error) throw inserted.error;
      } catch (failure) {
        // No half-made sketch: undo the row (translations and images cascade).
        await db.from("sketches").delete().eq("id", id);
        throw failure;
      }
    },
    async update(id, draft) {
      const { data, error } = await db
        .from("sketches")
        .update({
          ratio: draft.ratio,
          room: draft.room,
          tape: draft.tape,
          published: draft.published,
        })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (data.length === 0) return false;
      const upserted = await db
        .from("sketch_translations")
        .upsert(translationRows(id, draft.translations), {
          onConflict: "sketch_id,locale",
        });
      if (upserted.error) throw upserted.error;
      return true;
    },
    async setSort(updates) {
      const results = await Promise.all(
        updates.map(({ id, sort }) =>
          db.from("sketches").update({ sort }).eq("id", id),
        ),
      );
      for (const { error } of results) if (error) throw error;
    },
    async imagesOf(id) {
      const { data, error } = await db
        .from("images")
        .select("original_path, variants")
        .eq("sketch_id", id);
      if (error) throw error;
      return data;
    },
    async remove(id) {
      const { data, error } = await db
        .from("sketches")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
  };
}

function asVariants(value: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (typeof value === "object" && value !== null) {
    for (const [width, path] of Object.entries(value)) {
      if (typeof path === "string") result[width] = path;
    }
  }
  return result;
}

/** Every sketch in display order (hidden ones too), for the studio. */
export async function listSketchesForStudio(
  db: DbClient,
): Promise<StudioSketch[]> {
  const { data, error } = await db
    .from("sketches")
    .select(
      "id, ratio, room, tape, published, sketch_translations(locale, caption, alt), images(variants)",
    )
    .order("sort")
    .order("created_at");
  if (error) throw error;
  return data.map((row) => {
    const translations = byLocale(
      row.sketch_translations as {
        locale: Locale;
        caption: string;
        alt: string;
      }[],
    );
    return {
      id: row.id,
      ratio: row.ratio,
      room: row.room,
      tape: row.tape,
      published: row.published,
      texts: {
        en: {
          caption: translations.en?.caption ?? "",
          alt: translations.en?.alt ?? "",
        },
        es: {
          caption: translations.es?.caption ?? "",
          alt: translations.es?.alt ?? "",
        },
      },
      variants: asVariants(row.images[0]?.variants),
    };
  });
}
