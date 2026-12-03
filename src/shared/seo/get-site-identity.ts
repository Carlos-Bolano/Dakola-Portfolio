import { getTranslations } from "next-intl/server";
import { getSettings } from "@/shared/data/public-queries";
import type { Locale } from "@/shared/i18n/locale";
import { SITE_NAME } from "./page-metadata";
import { resolveSiteIdentity, type SiteIdentity } from "./site-identity";

/**
 * Site title and description for a language: the studio settings (cached
 * under the `settings` tag, so saving them refreshes the metadata), else the
 * built-in `Seo` copy.
 */
export async function getSiteIdentity(locale: Locale): Promise<SiteIdentity> {
  const [settings, seo] = await Promise.all([
    getSettings(),
    getTranslations({ locale, namespace: "Seo" }),
  ]);
  return resolveSiteIdentity(settings?.translations[locale], {
    title: SITE_NAME,
    description: seo("description.home"),
  });
}
