import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { HomeView } from "@/modules/home/ui/HomeView";
import {
  getSettings,
  listPublishedArtworks,
  listPublishedCollections,
  listPublishedSketches,
} from "@/shared/data/public-queries";
import { buildAlternates } from "@/shared/i18n/alternates";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import { staticHrefs } from "@/shared/shell/route-alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = requireLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: { absolute: "DAKOLA" },
    description: t("home"),
    alternates: buildAlternates(locale, staticHrefs("/")),
  };
}

export default async function HomePage() {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const [collections, artworks, sketches, settings] = await Promise.all([
    listPublishedCollections(),
    listPublishedArtworks(),
    listPublishedSketches(),
    getSettings(),
  ]);

  return (
    <PageFrame route="/" languageHrefs={staticHrefs("/")} flush>
      <HomeView
        locale={locale}
        collections={collections}
        artworks={artworks}
        sketches={sketches}
        settings={settings}
      />
    </PageFrame>
  );
}
