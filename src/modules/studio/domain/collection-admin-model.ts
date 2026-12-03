import type { Room } from "@/shared/design-system/rooms";
import { isBlank } from "@/shared/i18n/fallback";
import { otherLocale, type Locale } from "@/shared/i18n/locale";
import type {
  CollectionFormInput,
  CollectionLocaleFields,
} from "./collection-form";

/** An artwork a collection holds, as the cover picker lists it. */
export interface StudioCollectionArtwork {
  readonly id: string;
  readonly title: string;
  /** Smallest variant of the main image, or null without a picture. */
  readonly thumbnailPath: string | null;
}

/** One collection as the studio shows it (drafts and hidden ones included). */
export interface StudioCollection {
  readonly id: string;
  readonly displayOrder: number;
  readonly room: Room;
  readonly coverArtworkId: string | null;
  readonly published: boolean;
  readonly artworkCount: number;
  readonly texts: Record<Locale, CollectionLocaleFields>;
  readonly artworks: readonly StudioCollectionArtwork[];
}

/** The name in the studio language, else the other language, else `fallback`. */
export function collectionDisplayName(
  collection: Pick<StudioCollection, "texts">,
  locale: Locale,
  fallback: string,
): string {
  for (const code of [locale, otherLocale(locale)]) {
    const name = collection.texts[code].name;
    if (!isBlank(name)) return name.trim();
  }
  return fallback;
}

export function toCollectionForm(
  collection: StudioCollection,
): CollectionFormInput {
  return {
    room: collection.room,
    coverArtworkId: collection.coverArtworkId ?? "",
    en: { ...collection.texts.en },
    es: { ...collection.texts.es },
  };
}
