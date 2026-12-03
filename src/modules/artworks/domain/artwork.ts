import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { Locale } from "@/shared/i18n/locale";

export type ArtworkStatus = "draft" | "published";
export type ImageKind = "main" | "process" | "detail" | "sketch";
export type DownloadKind = "phone" | "desktop" | "print";

export interface Artwork {
  readonly id: string;
  readonly plateNo: number;
  readonly year: number | null;
  readonly room: Room;
  readonly ratio: Ratio;
  readonly collectionId: string | null;
  readonly dimensions: string | null;
  readonly status: ArtworkStatus;
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
  readonly sort: number;
  readonly publishedAt: string | null;
}

export interface ArtworkTranslation {
  readonly locale: Locale;
  readonly title: string;
  readonly slug: string;
  readonly description: string;
  readonly story: string;
  readonly inspiration: string;
  readonly artistNote: string;
  readonly alt: string;
  /** Written in the artist's voice, so per language (not part of completeness). */
  readonly category: string;
  readonly medium: string;
  readonly tools: string;
}

/** Per-language text for one image: playful caption and alt text. */
export interface ImageTranslation {
  readonly caption: string;
  readonly alt: string;
}

export interface ArtworkImage {
  readonly id: string;
  readonly kind: ImageKind;
  readonly sort: number;
  /** Width in pixels mapped to a public storage path. */
  readonly variants: Readonly<Record<string, string>>;
  readonly width: number | null;
  readonly height: number | null;
  readonly translations: Partial<Record<Locale, ImageTranslation>>;
}

/** A downloadable wallpaper or printable; `path` is a public media path, never an original. */
export interface Download {
  readonly kind: DownloadKind;
  readonly path: string;
  readonly enabled: boolean;
}

/** An artwork with whatever translations and images exist for it. */
export interface ArtworkRecord {
  readonly artwork: Artwork;
  readonly translations: Partial<Record<Locale, ArtworkTranslation>>;
  /** Ordered by kind, then sort. */
  readonly images: readonly ArtworkImage[];
}

export interface ArtworkDetail extends ArtworkRecord {
  readonly downloads: readonly Download[];
  /** Neighbors in sort order, wrapping around; null when the artwork is alone. */
  readonly previous: ArtworkRecord | null;
  readonly next: ArtworkRecord | null;
}
