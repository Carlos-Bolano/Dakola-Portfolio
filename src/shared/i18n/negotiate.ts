import { isLocale, LOCALES, type Locale } from "./locale";

/** Language tags from an Accept-Language header, best first; `q=0` is dropped. */
export function parseAcceptLanguage(
  header: string | null | undefined,
): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="))
        ?.slice(2);
      const quality = q === undefined ? 1 : Number.parseFloat(q);
      return { tag: tag.trim().toLowerCase(), quality, index };
    })
    .filter(({ tag, quality }) => tag !== "" && tag !== "*" && quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map(({ tag }) => tag);
}

export interface NegotiationInput {
  /** Value of the remembered-language cookie, if any. */
  cookie: string | undefined;
  acceptLanguage: string | null | undefined;
  fallback: Locale;
}

/** Remembered cookie, then Accept-Language, then the fallback. */
export function negotiateLocale({
  cookie,
  acceptLanguage,
  fallback,
}: NegotiationInput): Locale {
  return decidedLocale({ cookie, acceptLanguage }) ?? fallback;
}

/**
 * The language the visitor's own signals decide (remembered cookie, then
 * Accept-Language), or null when neither does. Null is when the site's default
 * language from the studio settings applies.
 */
export function decidedLocale(input: {
  cookie: string | undefined;
  acceptLanguage: string | null | undefined;
}): Locale | null {
  if (isLocale(input.cookie)) return input.cookie;
  for (const tag of parseAcceptLanguage(input.acceptLanguage)) {
    const language = tag.split("-")[0];
    const match = LOCALES.find((locale) => locale === language);
    if (match) return match;
  }
  return null;
}

/** The locale in the first path segment, or null when there is none. */
export function localeFromPathname(pathname: string): Locale | null {
  const first = pathname.split("/")[1];
  return isLocale(first) ? first : null;
}
