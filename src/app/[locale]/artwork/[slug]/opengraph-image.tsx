import { resolveTitleAndAlt } from "@/modules/artworks/ui/artwork-ui";
import { getArtworkBySlug } from "@/shared/data/public-queries";
import { ogEyebrow } from "@/modules/artworks/domain/og-eyebrow";
import { isLocale } from "@/shared/i18n/locale";
import { decodeSlug } from "@/shared/i18n/require-locale";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  loadOgArtwork,
  renderOgCard,
} from "@/shared/seo/og-card";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Artwork card: its derivative on paper in its room, or a branded block. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const detail = isLocale(locale)
    ? await getArtworkBySlug(locale, decodeSlug(slug))
    : null;
  if (!isLocale(locale) || !detail) {
    return renderOgCard({ title: "DAKOLA", artwork: null });
  }
  const { title } = resolveTitleAndAlt(locale, detail.translations);
  const main = detail.images.find((i) => i.kind === "main");
  return renderOgCard({
    title,
    eyebrow: ogEyebrow(detail.artwork.plateNo),
    room: detail.artwork.room,
    artwork: await loadOgArtwork(main?.variants),
  });
}
