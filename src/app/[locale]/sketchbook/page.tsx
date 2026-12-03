import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { SketchbookView } from "@/modules/sketchbook/ui/SketchbookView";
import { listPublishedSketches } from "@/shared/data/public-queries";
import { getSiteIdentity } from "@/shared/seo/get-site-identity";
import { buildPageMetadata } from "@/shared/seo/page-metadata";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import { staticHrefs } from "@/shared/shell/route-alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sketchbook">): Promise<Metadata> {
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
    title: t("sketchbook"),
    description: seo("description.sketchbook"),
    hrefs: staticHrefs("/sketchbook"),
  });
}

export default async function Page() {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const sketches = await listPublishedSketches();

  return (
    <PageFrame
      route="/sketchbook"
      languageHrefs={staticHrefs("/sketchbook")}
      flush
    >
      <SketchbookView locale={locale} sketches={sketches} />
    </PageFrame>
  );
}
