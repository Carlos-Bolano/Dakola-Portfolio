import type { Locale } from "@/shared/i18n/locale";

export interface SiteSettings {
  readonly artistName: string;
  readonly email: string | null;
  readonly instagram: string | null;
  readonly defaultLocale: Locale;
}

export interface SettingsTranslation {
  readonly locale: Locale;
  readonly tagline: string;
  readonly siteTitle: string;
  readonly siteDescription: string;
  readonly intro: string;
  readonly aboutHeadline: string;
  readonly aboutArtist: string;
  readonly aboutApproach: string;
  readonly aboutObsessions: readonly string[];
  readonly availableFor: string;
  /** Address shown to visitors reading this language; may be empty. */
  readonly contactEmail: string;
}

export interface SettingsRecord {
  readonly settings: SiteSettings;
  readonly translations: Partial<Record<Locale, SettingsTranslation>>;
}
