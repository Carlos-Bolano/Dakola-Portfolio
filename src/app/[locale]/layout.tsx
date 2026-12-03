import type { Metadata } from "next";
import * as rootParams from "next/root-params";
import { LOCALES } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { getSiteIdentity } from "@/shared/seo/get-site-identity";
import { SITE_NAME } from "@/shared/seo/page-metadata";
import { getSiteUrl } from "@/shared/seo/site-url";
import { CustomCursor } from "@/shared/shell/CustomCursor";
import { ScrollReveal } from "@/shared/shell/ScrollReveal";
import { RootDocument } from "@/shared/shell/RootDocument";

/**
 * Defaults for every page: the site title (from the studio settings) is the
 * title of pages without one (the home); other pages read "<page> — DAKOLA",
 * because the long site title already starts with the name. The site
 * description is used by pages without a description of their own.
 */
export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = requireLocale((await params).locale);
  const site = await getSiteIdentity(locale);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { template: `%s — ${SITE_NAME}`, default: site.title },
    description: site.description,
  };
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const locale = requireLocale((await rootParams.locale()) ?? "");
  return (
    <RootDocument lang={locale}>
      {children}
      <ScrollReveal />
      <CustomCursor />
    </RootDocument>
  );
}
