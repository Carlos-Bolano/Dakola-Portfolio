import type { EntityPath } from "@/shared/i18n/entity-route";
import { createPublicSupabase } from "@/shared/supabase/public";

/**
 * Whether a published artwork or collection answers to this slug in this
 * language. Uncached on purpose: the proxy asks before the page streams, so
 * an unknown slug gets a real 404 status. Row-level security already hides
 * drafts and unpublished collections from the anonymous client. When the
 * database cannot be asked, the page itself decides (it still renders the
 * not-found UI), so this resolves true.
 */
export async function publishedSlugExists({
  locale,
  entity,
  slug,
}: EntityPath): Promise<boolean> {
  try {
    const db = createPublicSupabase();
    const { data, error } =
      entity === "artwork"
        ? await db
            .from("artwork_translations")
            .select("artwork_id")
            .eq("locale", locale)
            .eq("slug", slug)
            .maybeSingle()
        : await db
            .from("collection_translations")
            .select("collection_id")
            .eq("locale", locale)
            .eq("slug", slug)
            .maybeSingle();
    if (error) return true;
    return data !== null;
  } catch {
    return true;
  }
}
