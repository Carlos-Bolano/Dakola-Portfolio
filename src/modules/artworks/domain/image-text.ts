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
): { caption: string; alt: string } {
  const own = image.translations[locale];
  const other = image.translations[otherLocale(locale)];
  const pick = (field: "caption" | "alt") =>
    !isBlank(own?.[field]) ? own![field] : (other?.[field] ?? "");
  const caption = pick("caption");
  const alt = pick("alt");
  return { caption, alt: isBlank(alt) ? caption : alt };
}
