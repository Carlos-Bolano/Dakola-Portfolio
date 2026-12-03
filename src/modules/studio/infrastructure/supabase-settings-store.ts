import type { DbClient } from "@/shared/supabase/types";
import { LOCALES } from "@/shared/i18n/locale";
import type { SettingsStore } from "../application/admin-ports";

/** Writes the settings form with the artist session (RLS). */
export function createSupabaseSettingsStore(db: DbClient): SettingsStore {
  return {
    async save(draft) {
      const settings = await db
        .from("settings")
        .update({
          artist_name: draft.artistName,
          instagram: draft.instagram,
          default_locale: draft.defaultLocale,
        })
        .eq("id", true)
        .select("id");
      if (settings.error) throw settings.error;
      if (settings.data.length === 0) {
        throw new Error("The settings row does not exist.");
      }
      // Only the columns the form owns: About copy in the same row stays as it is.
      const translations = await db.from("settings_translations").upsert(
        LOCALES.map((locale) => ({
          locale,
          tagline: draft.translations[locale].tagline,
          site_title: draft.translations[locale].siteTitle,
          site_description: draft.translations[locale].siteDescription,
          contact_email: draft.translations[locale].contactEmail,
        })),
        { onConflict: "locale" },
      );
      if (translations.error) throw translations.error;
    },
  };
}
