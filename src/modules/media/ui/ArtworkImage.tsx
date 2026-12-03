import type { CSSProperties } from "react";
import {
  ArtworkPlaceholder,
  type HatName,
  type Room,
} from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import type { Ratio } from "@/shared/domain/ratio";
import type { Locale } from "@/shared/i18n/locale";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { buildPublicMediaUrl } from "../domain/public-url";
import { buildSrcSet } from "../domain/srcset";
import styles from "./ArtworkImage.module.css";

/** The part of an image row the component needs (a subset of `ArtworkImage`). */
export interface ImageSource {
  /** Width in pixels mapped to a public `media` path, e.g. `{ "640": "a/640.webp" }`. */
  readonly variants: Readonly<Record<string, string>>;
  /** Pixel size of the largest variant; sets intrinsic width/height. */
  readonly width: number | null;
  readonly height: number | null;
}

export interface ArtworkImageProps {
  /** Null (or no usable variants) renders the placeholder instead. */
  image: ImageSource | null;
  /**
   * Meaningful alt text from the translations. Pass "" for a decorative image
   * (the surrounding link or caption already names it).
   */
  alt: string;
  /** Language of `alt` when it was borrowed from the other language. */
  altLang?: Locale;
  /** Box ratio; reserves the space so the page never shifts when the image loads. */
  ratio: Ratio;
  /** Placeholder color (callers pass the contrasting mate when on a same-room page). */
  room: Room;
  /** Placeholder paper-tag label, e.g. "Artwork · Nº 014 · portrait". Omit for none. */
  placeholderLabel?: string;
  hat?: HatName;
  /** CSS `sizes` for the responsive `<img>`; describe the rendered width. */
  sizes: string;
  /** The hero image: eager and `fetchpriority="high"`. Everything else is lazy. */
  priority?: boolean;
  /** Tag placement of the placeholder: "hero" on the artwork page. */
  variant?: "plate" | "hero";
  /** Scale 1.02 on hover (placeholder or image). */
  interactive?: boolean;
  className?: string;
  /** Extra inline style for the outer element (e.g. a CSS variable for its size). */
  style?: CSSProperties;
}

/**
 * One artwork image, real or placeholder.
 *
 * Contract for the media pipeline (Phase 5): store each derivative under the
 * public `media` bucket and write the `images.variants` jsonb as
 * `{ "<width px>": "<path>" }` plus the pixel `width`/`height` of the original
 * aspect. With variants present this renders a responsive `<img>` with
 * `srcset` + `sizes`, intrinsic `width`/`height` attributes, `loading="lazy"`
 * (except `priority`), and the translated `alt`. Without variants (the seed
 * has none) it renders `ArtworkPlaceholder` in the room color and ratio, with
 * `role="img"` and the same alt so the page reads identically.
 *
 * The outer element always has the requested `aspect-ratio`, so a caller can
 * size it (width, flex-basis) without knowing which of the two it got.
 */
export function ArtworkImage({
  image,
  alt,
  altLang,
  ratio,
  room,
  placeholderLabel,
  hat,
  sizes,
  priority = false,
  variant = "plate",
  interactive = false,
  className,
  style,
}: ArtworkImageProps) {
  const aspectRatio = ratio.replace("/", " / ");
  const sources = image
    ? buildSrcSet(image.variants, (path) =>
        buildPublicMediaUrl(getSupabaseEnv().url, path),
      )
    : null;

  if (!image || !sources) {
    return (
      <div
        className={className}
        style={{ ...style, aspectRatio }}
        data-art=""
        {...(alt
          ? { role: "img", "aria-label": alt, lang: altLang }
          : { "aria-hidden": true })}
      >
        <ArtworkPlaceholder
          room={room}
          ratio={ratio}
          label={placeholderLabel}
          hat={hat}
          variant={variant}
          interactive={interactive}
        />
      </div>
    );
  }

  return (
    <div
      className={cx(styles.frame, interactive && "ds-hover-scale", className)}
      style={{ ...style, aspectRatio }}
      data-art=""
    >
      {/* A plain <img>: the derivatives are already generated at fixed widths, so
          the Next.js image optimizer (and its cost) is not needed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.image}
        src={sources.src}
        srcSet={sources.srcSet}
        sizes={sizes}
        width={image.width ?? undefined}
        height={image.height ?? undefined}
        alt={alt}
        lang={altLang}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding={priority ? "sync" : "async"}
      />
    </div>
  );
}
