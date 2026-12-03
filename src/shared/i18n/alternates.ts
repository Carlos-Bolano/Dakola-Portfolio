import { DEFAULT_LOCALE, LOCALES, type Locale } from "./locale";

export interface PageAlternates {
  canonical: string;
  languages: Record<string, string>;
}

/**
 * Canonical plus hreflang alternates (one per locale that has the page, and
 * `x-default`). Hrefs are paths; `metadataBase` makes them absolute.
 */
export function buildAlternates(
  current: Locale,
  hrefs: Partial<Record<Locale, string>>,
): PageAlternates {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) {
    const href = hrefs[locale];
    if (href) languages[locale] = href;
  }
  const xDefault = hrefs[DEFAULT_LOCALE] ?? Object.values(languages)[0];
  if (xDefault) languages["x-default"] = xDefault;
  return { canonical: hrefs[current] ?? xDefault ?? "/", languages };
}
