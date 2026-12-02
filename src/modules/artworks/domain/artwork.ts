import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { Locale } from "@/shared/i18n/locale";

export type ArtworkStatus = "draft" | "published";
export type ImageKind = "main" | "process" | "detail" | "sketch";

export interface Artwork {
  readonly id: string;
  readonly plateNo: number;
  readonly year: number | null;
  readonly room: Room;
  readonly ratio: Ratio;
  readonly collectionId: string | null;
  readonly category: string | null;
  readonly medium: string | null;
  readonly tools: string | null;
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
}

export interface ArtworkImage {
  readonly id: string;
  readonly kind: ImageKind;
  readonly sort: number;
  /** Width in pixels mapped to a public storage path. */
  readonly variants: Readonly<Record<string, string>>;
  readonly width: number | null;
  readonly height: number | null;
}

/** An artwork with whatever translations exist for it. */
export interface ArtworkRecord {
  readonly artwork: Artwork;
  readonly translations: Partial<Record<Locale, ArtworkTranslation>>;
}

export interface ArtworkDetail extends ArtworkRecord {
  readonly images: readonly ArtworkImage[];
  /** Neighbors in sort order, wrapping around; null when the artwork is alone. */
  readonly previous: ArtworkRecord | null;
  readonly next: ArtworkRecord | null;
}
