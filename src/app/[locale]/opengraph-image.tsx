import { getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/shared/seo/og-card";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Site-wide branded card, used by every page without a card of its own. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const t = await getTranslations({ locale, namespace: "Seo" });
  return renderOgCard({
    title: t("fallbackCardTitle"),
    room: "mustard",
    artwork: null,
  });
}
