import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { slugsOf } from "@/modules/artworks/ui/artwork-ui";
import { ArtworkDetailView } from "@/modules/artworks/ui/ArtworkDetailView";
import {
  getArtworkBySlug,
  listPublishedArtworks,
  listPublishedCollections,
} from "@/shared/data/public-queries";
import { getSiteIdentity } from "@/shared/seo/get-site-identity";
import { buildPageMetadata } from "@/shared/seo/page-metadata";
import { resolveFields } from "@/shared/i18n/fallback";
import { LOCALES } from "@/shared/i18n/locale";
import { decodeSlug, requireLocale } from "@/shared/i18n/require-locale";
import { PageFallback } from "@/shared/shell/PageFallback";
import { PageFrame } from "@/shared/shell/PageFrame";
import { entityHrefs } from "@/shared/shell/route-alternates";

const METADATA_FIELDS = ["title", "description"] as const;

export async function generateStaticParams() {
  const artworks = await listPublishedArtworks();
  return artworks.flatMap(({ translations }) =>
    LOCALES.flatMap((locale) => {
      const slug = translations[locale]?.slug;
      return slug ? [{ locale, slug }] : [];
    }),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/artwork/[slug]">): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const artwork = await getArtworkBySlug(locale, decodeSlug(slug));
  if (!artwork) return {};
  const { pageHrefs } = entityHrefs(
    "/artwork/[slug]",
    "/collections",
    slugsOf(artwork.translations),
  );
  const resolved = resolveFields(locale, artwork.translations, METADATA_FIELDS);
  const site = await getSiteIdentity(locale);
  return buildPageMetadata({
    site,
    locale,
    title: resolved.values.title,
    description: resolved.values.description || undefined,
    hrefs: pageHrefs,
    type: "article",
  });
}

export default function ArtworkPage({
  params,
}: PageProps<"/[locale]/artwork/[slug]">) {
  // URL data is read in a suspended leaf so the app shell stays shared.
  return (
    <Suspense fallback={<PageFallback route="/artwork/[slug]" />}>
      <ArtworkPageContent params={params} />
    </Suspense>
  );
}

async function ArtworkPageContent({
  params,
}: Pick<PageProps<"/[locale]/artwork/[slug]">, "params">) {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const artwork = await getArtworkBySlug(locale, decodeSlug(slug));
  if (!artwork) notFound();
  const [all, collections] = await Promise.all([
    listPublishedArtworks(),
    listPublishedCollections(),
  ]);
  const { switchHrefs } = entityHrefs(
    "/artwork/[slug]",
    "/collections",
    slugsOf(artwork.translations),
  );

  return (
    <PageFrame
      route="/artwork/[slug]"
      languageHrefs={switchHrefs}
      room={artwork.artwork.room}
      flush
    >
      <ArtworkDetailView
        locale={locale}
        detail={artwork}
        all={all}
        collections={collections}
      />
    </PageFrame>
  );
}
