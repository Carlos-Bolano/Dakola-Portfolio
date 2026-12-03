import type { Metadata } from "next";
import { buildAlternates } from "@/shared/i18n/alternates";
import { LOCALES, type Locale } from "@/shared/i18n/locale";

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
  /** Page title without the brand; null for the home page (brand only). */
  title: string | null;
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
  description,
  hrefs,
  type = "website",
  inheritCard = false,
}: PageMetadataInput): Metadata {
  const alternates = buildAlternates(locale, hrefs);
  const card = inheritCard ? SITE_CARD[locale] : undefined;
  const cardTitle = title ? `${title} — ${SITE_NAME}` : SITE_NAME;
  return {
    title: title ?? { absolute: SITE_NAME },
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
