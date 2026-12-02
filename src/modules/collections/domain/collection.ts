import type { Room } from "@/shared/design-system/rooms";
import type { Locale } from "@/shared/i18n/locale";

export interface Collection {
  readonly id: string;
  readonly displayOrder: number;
  readonly coverArtworkId: string | null;
  readonly room: Room;
  readonly published: boolean;
}

export interface CollectionTranslation {
  readonly locale: Locale;
  readonly name: string;
  readonly slug: string;
  readonly description: string;
}

export interface CollectionRecord {
  readonly collection: Collection;
  readonly translations: Partial<Record<Locale, CollectionTranslation>>;
  /** Number of published artworks in the collection. */
  readonly artworkCount: number;
}
