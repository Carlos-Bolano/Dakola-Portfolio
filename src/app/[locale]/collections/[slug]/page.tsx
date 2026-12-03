import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getCollectionBySlug,
  listPublishedCollections,
} from "@/shared/data/public-queries";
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

function slugsOf(translations: {
  en?: { slug: string };
  es?: { slug: string };
}) {
  return { en: translations.en?.slug, es: translations.es?.slug };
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
  return {
    title: resolved.values.name,
    description: resolved.values.description || undefined,
    alternates: buildAlternates(locale, pageHrefs),
  };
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

  const resolved = resolveFields(locale, record.translations, FIELDS);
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
    >
      <FieldText
        resolved={resolved}
        field="name"
        as="h1"
        className={styles.title}
      />
      <div className={styles.body}>
        {resolved.borrowedFields.length > 0 ? <FallbackNote /> : null}
        <FieldText resolved={resolved} field="description" />
      </div>
    </PageFrame>
  );
}
