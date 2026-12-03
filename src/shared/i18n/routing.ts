import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./locale";
import { PATHNAMES } from "./routes";

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  pathnames: PATHNAMES,
  // hreflang comes from page metadata: entity slugs differ per locale, so the
  // proxy cannot derive correct alternates from the pathname alone.
  alternateLinks: false,
  localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365 },
});

/** Name of the cookie that remembers the visitor's language. */
export const LOCALE_COOKIE = "NEXT_LOCALE";
