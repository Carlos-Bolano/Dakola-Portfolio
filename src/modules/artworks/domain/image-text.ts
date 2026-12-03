import { isBlank } from "@/shared/i18n/fallback";
import { otherLocale, type Locale } from "@/shared/i18n/locale";
import type { ArtworkImage } from "./artwork";

/**
 * Caption and alt text of an image for a locale. Each field falls back to the
 * other language, and a missing alt falls back to the caption.
 */
export function resolveImageText(
  locale: Locale,
  image: Pick<ArtworkImage, "translations">,
): {
  caption: string;
  alt: string;
  /** Language of the alt text when it was borrowed from the other one. */
  altLang?: Locale;
  /** Language of the caption when it was borrowed from the other one. */
  captionLang?: Locale;
} {
  const own = image.translations[locale];
  const otherLang = otherLocale(locale);
  const other = image.translations[otherLang];
  const pick = (field: "caption" | "alt") =>
    !isBlank(own?.[field]) ? own![field] : (other?.[field] ?? "");
  const borrowedFrom = (field: "caption" | "alt") =>
    isBlank(own?.[field]) && !isBlank(other?.[field]) ? otherLang : undefined;
  const caption = pick("caption");
  const alt = pick("alt");
  const captionLang = borrowedFrom("caption");
  const altLang = isBlank(alt) ? captionLang : borrowedFrom("alt");
  return {
    caption,
    alt: isBlank(alt) ? caption : alt,
    ...(altLang && { altLang }),
    ...(captionLang && { captionLang }),
  };
}
