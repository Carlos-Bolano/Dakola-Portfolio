import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ContactView } from "@/modules/messages/ui/ContactView";
import { getSettings } from "@/shared/data/public-queries";
import { buildAlternates } from "@/shared/i18n/alternates";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import { staticHrefs } from "@/shared/shell/route-alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const locale = requireLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: t("contact"),
    alternates: buildAlternates(locale, staticHrefs("/contact")),
  };
}

export default async function Page() {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const settings = await getSettings();

  return (
    <PageFrame
      route="/contact"
      languageHrefs={staticHrefs("/contact")}
      room="petrol"
      flush
    >
      <ContactView locale={locale} settings={settings} />
    </PageFrame>
  );
}
