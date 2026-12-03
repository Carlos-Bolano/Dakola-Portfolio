import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { localizedHref, type RoutePath } from "@/shared/i18n/routes";

type Slugs = Partial<Record<Locale, string | undefined>>;

export interface SitemapEntity {
  readonly slugs: Slugs;
  /** ISO timestamp, when known. */
  readonly lastModified: string | null;
}

export interface SitemapSource {
  readonly collections: readonly SitemapEntity[];
  readonly artworks: readonly SitemapEntity[];
  readonly hasSketches: boolean;
}

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  alternates: { languages: Record<string, string> };
}

const STATIC_ROUTES: readonly RoutePath[] = [
  "/",
  "/collections",
  "/about",
  "/contact",
];

function entriesFor(
  siteUrl: string,
  hrefs: Partial<Record<Locale, string>>,
  lastModified: string | null,
): SitemapEntry[] {
  const absolute: Partial<Record<Locale, string>> = {};
  for (const locale of LOCALES) {
    const href = hrefs[locale];
    if (href) absolute[locale] = `${siteUrl}${href}`;
  }
  const languages: Record<string, string> = { ...absolute };
  const xDefault = absolute.en ?? Object.values(absolute)[0];
  if (xDefault) languages["x-default"] = xDefault;
  return LOCALES.flatMap((locale) => {
    const url = absolute[locale];
    if (!url) return [];
    const entry: SitemapEntry = { url, alternates: { languages } };
    if (lastModified) entry.lastModified = new Date(lastModified);
    return [entry];
  });
}

function routeHrefs(
  route: RoutePath,
  slugs?: Slugs,
): Partial<Record<Locale, string>> {
  const hrefs: Partial<Record<Locale, string>> = {};
  for (const locale of LOCALES) {
    if (!slugs) {
      hrefs[locale] = localizedHref(locale, route);
      continue;
    }
    const slug = slugs[locale];
    if (slug) hrefs[locale] = localizedHref(locale, route, { slug });
  }
  return hrefs;
}

/** Every public, published URL in both languages, each with its alternates. */
export function buildSitemapEntries(
  siteUrl: string,
  source: SitemapSource,
): SitemapEntry[] {
  const routes = source.hasSketches
    ? [...STATIC_ROUTES, "/sketchbook" as const]
    : STATIC_ROUTES;
  return [
    ...routes.flatMap((route) => entriesFor(siteUrl, routeHrefs(route), null)),
    ...source.collections.flatMap((c) =>
      entriesFor(
        siteUrl,
        routeHrefs("/collections/[slug]", c.slugs),
        c.lastModified,
      ),
    ),
    ...source.artworks.flatMap((a) =>
      entriesFor(
        siteUrl,
        routeHrefs("/artwork/[slug]", a.slugs),
        a.lastModified,
      ),
    ),
  ];
}
