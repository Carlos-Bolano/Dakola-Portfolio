import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getArtworkBySlug,
  listPublishedArtworks,
} from "@/shared/data/public-queries";
import { Eyebrow } from "@/shared/design-system";
import { buildAlternates } from "@/shared/i18n/alternates";
import { resolveFields } from "@/shared/i18n/fallback";
import { LOCALES } from "@/shared/i18n/locale";
import { decodeSlug, requireLocale } from "@/shared/i18n/require-locale";
import { FallbackNote } from "@/shared/shell/FallbackNote";
import { FieldText } from "@/shared/shell/FieldText";
import { PageFallback } from "@/shared/shell/PageFallback";
import { PageFrame } from "@/shared/shell/PageFrame";
import styles from "@/shared/shell/PlaceholderPage.module.css";
import { entityHrefs } from "@/shared/shell/route-alternates";

const FIELDS = ["title", "description", "story"] as const;

export async function generateStaticParams() {
  const artworks = await listPublishedArtworks();
  return artworks.flatMap(({ translations }) =>
    LOCALES.flatMap((locale) => {
      const slug = translations[locale]?.slug;
      return slug ? [{ locale, slug }] : [];
    }),
  );
}

function slugsOf(
  translations: Partial<Record<(typeof LOCALES)[number], { slug: string }>>,
) {
  return {
    en: translations.en?.slug,
    es: translations.es?.slug,
  };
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
  const resolved = resolveFields(locale, artwork.translations, FIELDS);
  return {
    title: resolved.values.title,
    description: resolved.values.description || undefined,
    alternates: buildAlternates(locale, pageHrefs),
  };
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

  const resolved = resolveFields(locale, artwork.translations, FIELDS);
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
    >
      <Eyebrow className={styles.meta}>
        {String(artwork.artwork.plateNo).padStart(2, "0")}
      </Eyebrow>
      <FieldText
        resolved={resolved}
        field="title"
        as="h1"
        className={styles.title}
      />
      <div className={styles.body}>
        {resolved.borrowedFields.length > 0 ? <FallbackNote /> : null}
        <FieldText resolved={resolved} field="description" />
        <FieldText resolved={resolved} field="story" />
      </div>
    </PageFrame>
  );
}
