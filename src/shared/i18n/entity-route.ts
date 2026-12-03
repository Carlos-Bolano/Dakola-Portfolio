import { decodeSlug } from "./require-locale";
import { isLocale, type Locale } from "./locale";
import { PATHNAMES } from "./routes";

export type PublicEntity = "artwork" | "collection";

export interface EntityPath {
  readonly locale: Locale;
  readonly entity: PublicEntity;
  readonly slug: string;
}

const ENTITY_ROUTES = [
  ["/artwork/[slug]", "artwork"],
  ["/collections/[slug]", "collection"],
] as const;

/**
 * Reads a public detail URL (`/es/obra/<slug>`) into its language, kind of
 * entity and decoded slug; null for any other path. Lets the proxy check that
 * the slug exists before the page starts streaming.
 */
export function parseEntityPath(pathname: string): EntityPath | null {
  const [, locale, ...rest] = pathname.replace(/\/+$/, "").split("/");
  if (!isLocale(locale) || rest.length !== 2) return null;
  const [segment, rawSlug] = rest;
  if (!rawSlug) return null;
  for (const [route, entity] of ENTITY_ROUTES) {
    if (PATHNAMES[route][locale] === `/${segment}/[slug]`) {
      return { locale, entity, slug: decodeSlug(rawSlug) };
    }
  }
  return null;
}
