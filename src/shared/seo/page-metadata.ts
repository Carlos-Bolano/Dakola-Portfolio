import type { Metadata } from "next";
import { buildAlternates } from "@/shared/i18n/alternates";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import type { SiteIdentity } from "./site-identity";

export const SITE_NAME = "DAKOLA";

const OG_LOCALES: Record<Locale, string> = { en: "en_US", es: "es_ES" };

/** Path of the site-wide card (`app/[locale]/opengraph-image`). */
const SITE_CARD: Record<Locale, string> = {
  en: "/en/opengraph-image",
  es: "/es/opengraph-image",
};

export function openGraphLocale(locale: Locale): string {
  return OG_LOCALES[locale];
}

export interface PageMetadataInput {
  locale: Locale;
  /** The site title and description from the studio settings (or built-in). */
  site: SiteIdentity;
  /** Page title without the site title; null for the home page (site title only). */
  title: string | null;
  /** Falls back to the site description when the page has none. */
  description?: string | undefined;
  /** Public path of this page per locale that has it. */
  hrefs: Partial<Record<Locale, string>>;
  type?: "website" | "article";
  /**
   * Card image path for pages whose segment has no `opengraph-image` of its
   * own: a page-level `openGraph` replaces the one inherited from a parent
   * segment, so the site card is named here instead.
   */
  inheritCard?: boolean;
}

/**
 * Title, description, canonical, hreflang alternates, Open Graph and Twitter
 * card of a public page. Images come from the segment's `opengraph-image`.
 */
export function buildPageMetadata({
  locale,
  title,
  site,
  description: pageDescription,
  hrefs,
  type = "website",
  inheritCard = false,
}: PageMetadataInput): Metadata {
  const alternates = buildAlternates(locale, hrefs);
  const card = inheritCard ? SITE_CARD[locale] : undefined;
  const description = pageDescription?.trim() || site.description;
  const cardTitle = title ? `${title} — ${site.title}` : site.title;
  return {
    title: title ?? { absolute: site.title },
    description,
    alternates,
    openGraph: {
      type,
      siteName: SITE_NAME,
      url: alternates.canonical,
      title: cardTitle,
      description,
      locale: openGraphLocale(locale),
      alternateLocale: LOCALES.filter(
        (other) => other !== locale && hrefs[other],
      ).map(openGraphLocale),
      ...(card
        ? {
            images: [
              { url: card, width: 1200, height: 630, type: "image/png" },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: cardTitle,
      description,
      ...(card ? { images: [card] } : {}),
    },
  };
}
