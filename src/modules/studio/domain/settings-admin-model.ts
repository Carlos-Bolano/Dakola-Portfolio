import type { SettingsRecord } from "@/modules/settings/domain/settings";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import type { SettingsFormInput, SettingsLocaleFields } from "./settings-form";

const BLANK: SettingsLocaleFields = {
  tagline: "",
  siteTitle: "",
  siteDescription: "",
  contactEmail: "",
};

/** Stored settings as the strings of the form; blanks for what is missing. */
export function toSettingsForm(
  record: SettingsRecord | null,
): SettingsFormInput {
  const fields = {} as Record<Locale, SettingsLocaleFields>;
  for (const locale of LOCALES) {
    const t = record?.translations[locale];
    fields[locale] = t
      ? {
          tagline: t.tagline,
          siteTitle: t.siteTitle,
          siteDescription: t.siteDescription,
          contactEmail: t.contactEmail,
        }
      : { ...BLANK };
  }
  return {
    artistName: record?.settings.artistName ?? "",
    instagram: record?.settings.instagram ?? "",
    defaultLocale: record?.settings.defaultLocale ?? "en",
    en: fields.en,
    es: fields.es,
  };
}
