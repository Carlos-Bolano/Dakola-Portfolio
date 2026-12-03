import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { slugsOf } from "@/modules/artworks/ui/artwork-ui";
import { CollectionDetailView } from "@/modules/collections/ui/CollectionDetailView";
import {
  getCollectionBySlug,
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

const FIELDS = ["name", "description"] as const;

export async function generateStaticParams() {
  const collections = await listPublishedCollections();
  return collections.flatMap(({ translations }) =>
    LOCALES.flatMap((locale) => {
      const slug = translations[locale]?.slug;
      return slug ? [{ locale, slug }] : [];
    }),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/collections/[slug]">): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const record = await getCollectionBySlug(locale, decodeSlug(slug));
  if (!record) return {};
  const { pageHrefs } = entityHrefs(
    "/collections/[slug]",
    "/collections",
    slugsOf(record.translations),
  );
  const resolved = resolveFields(locale, record.translations, FIELDS);
  const site = await getSiteIdentity(locale);
  return buildPageMetadata({
    site,
    inheritCard: true,
    locale,
    title: resolved.values.name,
    description: resolved.values.description || undefined,
    hrefs: pageHrefs,
  });
}

export default function CollectionPage({
  params,
}: PageProps<"/[locale]/collections/[slug]">) {
  // URL data is read in a suspended leaf so the app shell stays shared.
  return (
    <Suspense fallback={<PageFallback route="/collections/[slug]" />}>
      <CollectionPageContent params={params} />
    </Suspense>
  );
}

async function CollectionPageContent({
  params,
}: Pick<PageProps<"/[locale]/collections/[slug]">, "params">) {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const record = await getCollectionBySlug(locale, decodeSlug(slug));
  if (!record) notFound();
  const [collections, artworks] = await Promise.all([
    listPublishedCollections(),
    listPublishedArtworks(),
  ]);
  const { switchHrefs } = entityHrefs(
    "/collections/[slug]",
    "/collections",
    slugsOf(record.translations),
  );

  return (
    <PageFrame
      route="/collections/[slug]"
      languageHrefs={switchHrefs}
      room={record.collection.room}
      flush
    >
      <CollectionDetailView
        locale={locale}
        record={record}
        collections={collections}
        artworks={artworks.filter(
          (a) => a.artwork.collectionId === record.collection.id,
        )}
      />
    </PageFrame>
  );
}
