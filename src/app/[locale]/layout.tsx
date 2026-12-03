import type { Metadata } from "next";
import * as rootParams from "next/root-params";
import { LOCALES } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { RootDocument } from "@/shared/shell/RootDocument";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: { template: "%s — DAKOLA", default: "DAKOLA" },
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const locale = requireLocale((await rootParams.locale()) ?? "");
  return <RootDocument lang={locale}>{children}</RootDocument>;
}
