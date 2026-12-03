import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildAlternates } from "@/shared/i18n/alternates";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PlaceholderPage } from "@/shared/shell/PlaceholderPage";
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

export default function HomePage() {
  return <PlaceholderPage route="/" titleKey="home" />;
}
