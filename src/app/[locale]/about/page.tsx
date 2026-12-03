import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AboutView } from "@/modules/settings/ui/AboutView";
import { getSettings } from "@/shared/data/public-queries";
import { buildAlternates } from "@/shared/i18n/alternates";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import { staticHrefs } from "@/shared/shell/route-alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const locale = requireLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: t("about"),
    alternates: buildAlternates(locale, staticHrefs("/about")),
  };
}

export default async function Page() {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const settings = await getSettings();

  return (
    <PageFrame
      route="/about"
      languageHrefs={staticHrefs("/about")}
      room="dusty-sky"
      flush
    >
      <AboutView locale={locale} settings={settings} />
    </PageFrame>
  );
}
