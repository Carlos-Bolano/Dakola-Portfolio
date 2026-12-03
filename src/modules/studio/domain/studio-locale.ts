import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/locale";
import { negotiateLocale } from "@/shared/i18n/negotiate";

/** The artist's own UI language preference, independent of the public site. */
export const STUDIO_LOCALE_COOKIE = "STUDIO_LOCALE";

/** Saved cookie, then the browser language, then English. */
export function resolveStudioLocale(input: {
  cookie: string | undefined;
  acceptLanguage: string | null | undefined;
}): Locale {
  return negotiateLocale({ ...input, fallback: DEFAULT_LOCALE });
}
