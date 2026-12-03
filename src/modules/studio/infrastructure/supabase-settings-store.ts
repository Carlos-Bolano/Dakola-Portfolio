import type { DbClient } from "@/shared/supabase/types";
import { LOCALES } from "@/shared/i18n/locale";
import type { SettingsStore } from "../application/admin-ports";

/** Writes the settings form with the artist session (RLS). */
export function createSupabaseSettingsStore(db: DbClient): SettingsStore {
  return {
    async save(draft) {
      // Upsert, so a fresh database (no rows yet) is initialised by the first save.
      // Only the form's columns are written: `email` stays as it is.
      const settings = await db.from("settings").upsert(
        {
          id: true,
          artist_name: draft.artistName,
          instagram: draft.instagram,
          default_locale: draft.defaultLocale,
        },
        { onConflict: "id" },
      );
      if (settings.error) throw settings.error;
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
