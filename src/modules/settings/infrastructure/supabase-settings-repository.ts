import { byLocale } from "@/shared/supabase/collect";
import type { DbClient } from "@/shared/supabase/types";
import type { SettingsRecord } from "../domain/settings";
import type { SettingsRepository } from "../domain/settings-repository";

export function createSupabaseSettingsRepository(
  db: DbClient,
): SettingsRepository {
  return {
    async get(): Promise<SettingsRecord | null> {
      const [settings, translations] = await Promise.all([
        db.from("settings").select("*").maybeSingle(),
        db.from("settings_translations").select("*"),
      ]);
      if (settings.error) throw settings.error;
      if (translations.error) throw translations.error;
      if (!settings.data) return null;

      const row = settings.data;
      return {
        settings: {
          artistName: row.artist_name,
          email: row.email,
          instagram: row.instagram,
          defaultLocale: row.default_locale,
        },
        translations: byLocale(
          translations.data.map((t) => ({
            locale: t.locale,
            tagline: t.tagline,
            siteTitle: t.site_title,
            siteDescription: t.site_description,
            intro: t.intro,
            aboutHeadline: t.about_headline,
            aboutArtist: t.about_artist,
            aboutApproach: t.about_approach,
            aboutObsessions: t.about_obsessions,
            availableFor: t.available_for,
            contactEmail: t.contact_email,
          })),
        ),
      };
    },
  };
}
