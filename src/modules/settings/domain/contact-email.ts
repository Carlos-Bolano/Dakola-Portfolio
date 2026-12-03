import { isBlank } from "@/shared/i18n/fallback";
import { otherLocale, type Locale } from "@/shared/i18n/locale";
import type { SettingsRecord } from "./settings";

/**
 * The contact address to show a visitor reading `locale`: the one written for
 * that language, else the other language's, else the general site email.
 */
export function resolveContactEmail(
  locale: Locale,
  settings: SettingsRecord | null,
): string | null {
  if (!settings) return null;
  const candidates = [
    settings.translations[locale]?.contactEmail,
    settings.translations[otherLocale(locale)]?.contactEmail,
    settings.settings.email,
  ];
  const found = candidates.find((value) => !isBlank(value));
  return found ? found.trim() : null;
}
