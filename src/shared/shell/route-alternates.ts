import type { Locale } from "@/shared/i18n/locale";
import { LOCALES } from "@/shared/i18n/locale";
import { localizedHref, type RoutePath } from "@/shared/i18n/routes";

/** Per-locale hrefs of a page that has the same URL shape in every language. */
export function staticHrefs(route: RoutePath): Record<Locale, string> {
  return Object.fromEntries(
    LOCALES.map((locale) => [locale, localizedHref(locale, route)]),
  ) as Record<Locale, string>;
}

/**
 * Per-locale hrefs of an entity page. A locale without a slug links to the
 * section index instead, so the language switch never dead-ends.
 */
export function entityHrefs(
  route: RoutePath,
  indexRoute: RoutePath,
  slugs: Partial<Record<Locale, string | undefined>>,
): {
  switchHrefs: Record<Locale, string>;
  pageHrefs: Partial<Record<Locale, string>>;
} {
  const switchHrefs = {} as Record<Locale, string>;
  const pageHrefs: Partial<Record<Locale, string>> = {};
  for (const locale of LOCALES) {
    const slug = slugs[locale];
    if (slug) {
      pageHrefs[locale] = localizedHref(locale, route, { slug });
      switchHrefs[locale] = pageHrefs[locale];
    } else {
      switchHrefs[locale] = localizedHref(locale, indexRoute);
    }
  }
  return { switchHrefs, pageHrefs };
}
