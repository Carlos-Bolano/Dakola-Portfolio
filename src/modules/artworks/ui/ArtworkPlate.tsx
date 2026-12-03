import { PlateCaption, hatForPlate, type Room } from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import type { Locale } from "@/shared/i18n/locale";
import { entityLinkHref } from "@/shared/shell/route-alternates";
import { ArtworkImage } from "@/modules/media/ui/ArtworkImage";
import type { ArtworkRecord } from "../domain/artwork";
import { formatPlateNo } from "../domain/plate-number";
import { PlateLink } from "./PlateLink";
import styles from "./ArtworkPlate.module.css";
import {
  getPlaceholderLabeler,
  resolveTitleAndAlt,
  slugsOf,
} from "./artwork-ui";

export interface ArtworkPlateProps {
  locale: Locale;
  record: ArtworkRecord;
  /** Habitat line of the caption: the collection name. */
  habitat: string;
  /** Placeholder color (see `blockRoom`). */
  imageRoom: Room;
  /**
   * "show": caption always visible. "hover": caption slides in on hover and
   * keyboard focus, and is always visible on touch (`hover: none`) devices.
   */
  caption: "show" | "hover";
  /** CSS `sizes` of the image. */
  sizes: string;
  /** The page's LCP image: loaded eagerly with high fetch priority. */
  priority?: boolean;
}

/** A linked artwork with its specimen-plate caption (Plate in the design). */
export async function ArtworkPlate({
  locale,
  record,
  habitat,
  imageRoom,
  caption,
  sizes,
  priority = false,
}: ArtworkPlateProps) {
  const href = entityLinkHref(
    locale,
    "/artwork/[slug]",
    slugsOf(record.translations),
  );
  if (!href) return null;

  const { artwork } = record;
  const label = (await getPlaceholderLabeler())(artwork.plateNo, artwork.ratio);
  const { title, alt, altLang } = resolveTitleAndAlt(
    locale,
    record.translations,
  );
  const main = record.images.find((i) => i.kind === "main") ?? null;

  return (
    <PlateLink
      artworkId={artwork.id}
      href={href}
      className={styles.plate}
      data-reveal={priority ? undefined : ""}
    >
      <ArtworkImage
        image={main}
        alt={alt}
        altLang={altLang}
        ratio={artwork.ratio}
        room={imageRoom}
        placeholderLabel={label}
        hat={hatForPlate(artwork.plateNo)}
        sizes={sizes}
        priority={priority}
        interactive
      />
      <PlateCaption
        className={cx(caption === "hover" && styles.hoverCaption)}
        number={formatPlateNo(artwork.plateNo)}
        year={artwork.year ?? undefined}
        title={title}
        habitat={habitat}
      />
    </PlateLink>
  );
}
