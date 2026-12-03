import { getTranslations } from "next-intl/server";
import type { Room } from "@/shared/design-system";
import { mateRoom } from "@/shared/design-system";
import type { Ratio } from "@/shared/domain/ratio";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { formatPlateNo } from "../domain/plate-number";
import type { ArtworkRecord } from "../domain/artwork";

const RATIO_KEY = {
  "3/4": "portrait",
  "1/1": "square",
  "4/3": "landscape",
  "2/3": "tall",
} as const satisfies Record<Ratio, string>;

/** Placeholder paper-tag text, e.g. "Artwork · Nº 014 · portrait". */
export async function getPlaceholderLabeler() {
  const t = await getTranslations("Artwork");
  return (plateNo: number, ratio: Ratio) =>
    t("placeholderLabel", {
      plate: formatPlateNo(plateNo),
      ratio: t(`ratio.${RATIO_KEY[ratio]}`),
    });
}

/** Title and alt of an artwork for a locale; alt falls back to the title. */
export function resolveTitleAndAlt(
  locale: Locale,
  translations: ArtworkRecord["translations"],
): { title: string; alt: string; altLang?: Locale } {
  const { values, borrowed } = resolveFields(locale, translations, [
    "title",
    "alt",
  ]);
  const altLang = values.alt ? borrowed.alt : borrowed.title;
  return {
    title: values.title,
    alt: values.alt || values.title,
    ...(altLang && { altLang }),
  };
}

/**
 * Color for an artwork block shown on a page of `pageRoom`: its own room, or
 * the contrasting mate when that would be the page color itself.
 */
export function blockRoom(artworkRoom: Room, pageRoom: Room | null): Room {
  return artworkRoom === pageRoom ? mateRoom(artworkRoom) : artworkRoom;
}

export function slugsOf(translations: {
  en?: { slug: string };
  es?: { slug: string };
}) {
  return { en: translations.en?.slug, es: translations.es?.slug };
}
