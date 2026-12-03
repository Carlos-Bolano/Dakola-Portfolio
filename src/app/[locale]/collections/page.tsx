import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CollectionsIndexView } from "@/modules/collections/ui/CollectionsIndexView";
import {
  listPublishedArtworks,
  listPublishedCollections,
  listPublishedSketches,
} from "@/shared/data/public-queries";
import { getSiteIdentity } from "@/shared/seo/get-site-identity";
import { buildPageMetadata } from "@/shared/seo/page-metadata";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import { staticHrefs } from "@/shared/shell/route-alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/collections">): Promise<Metadata> {
  const locale = requireLocale((await params).locale);
  const [t, seo, site] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Seo" }),
    getSiteIdentity(locale),
  ]);
  return buildPageMetadata({
    inheritCard: true,
    site,
    locale,
    title: t("collections"),
    description: seo("description.collections"),
    hrefs: staticHrefs("/collections"),
  });
}

export default async function Page() {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const [collections, artworks, sketches] = await Promise.all([
    listPublishedCollections(),
    listPublishedArtworks(),
    listPublishedSketches(),
  ]);

  return (
    <PageFrame
      route="/collections"
      languageHrefs={staticHrefs("/collections")}
      flush
    >
      <CollectionsIndexView
        locale={locale}
        collections={collections}
        artworks={artworks}
        sketchCount={sketches.length}
      />
    </PageFrame>
  );
}
