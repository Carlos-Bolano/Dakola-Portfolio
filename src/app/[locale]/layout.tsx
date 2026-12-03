import type { Metadata } from "next";
import * as rootParams from "next/root-params";
import { LOCALES } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { getSiteUrl } from "@/shared/seo/site-url";
import { CustomCursor } from "@/shared/shell/CustomCursor";
import { ScrollReveal } from "@/shared/shell/ScrollReveal";
import { RootDocument } from "@/shared/shell/RootDocument";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { template: "%s — DAKOLA", default: "DAKOLA" },
};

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
