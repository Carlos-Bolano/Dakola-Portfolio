import type { ArtworkStatus } from "@/modules/artworks/domain/artwork";
import { isArtworkLocaleComplete } from "@/modules/artworks/domain/completeness";
import { formatPlateNo } from "@/modules/artworks/domain/plate-number";
import type { Room } from "@/shared/design-system/rooms";
import { isBlank } from "@/shared/i18n/fallback";
import { LOCALES, otherLocale, type Locale } from "@/shared/i18n/locale";

export interface ArtworkListSource {
  readonly id: string;
  readonly plateNo: number;
  readonly year: number | null;
  readonly room: Room;
  readonly status: ArtworkStatus;
  readonly collectionId: string | null;
  /** Smallest public variant of the main image, if one exists. */
  readonly thumbnailPath: string | null;
  readonly translations: Partial<
    Record<
      Locale,
      {
        title: string;
        slug: string;
        description: string;
        story: string;
      }
    >
  >;
}

export type CollectionNames = ReadonlyMap<
  string,
  Partial<Record<Locale, string>>
>;

export interface ArtworkListRow {
  readonly id: string;
  readonly plateLabel: string;
  /** Null when neither language has a title yet. */
  readonly title: string | null;
  readonly collection: string | null;
  readonly year: number | null;
  readonly status: ArtworkStatus;
  readonly room: Room;
  readonly thumbnailPath: string | null;
  readonly completeness: Record<Locale, boolean>;
  /** Public page to open; only published artworks have one. */
  readonly view: { readonly locale: Locale; readonly slug: string } | null;
}

function firstFilled(
  uiLocale: Locale,
  pick: (locale: Locale) => string | undefined,
): { locale: Locale; value: string } | null {
  for (const locale of [uiLocale, otherLocale(uiLocale)]) {
    const value = pick(locale);
    if (!isBlank(value)) return { locale, value: value as string };
  }
  return null;
}

export function toArtworkListRow(
  source: ArtworkListSource,
  collectionNames: CollectionNames,
  uiLocale: Locale,
): ArtworkListRow {
  const title = firstFilled(
    uiLocale,
    (l) => source.translations[l]?.title,
  )?.value;
  const slug = firstFilled(uiLocale, (l) => source.translations[l]?.slug);
  const collection = source.collectionId
    ? firstFilled(
        uiLocale,
        (l) => collectionNames.get(source.collectionId as string)?.[l],
      )?.value
    : undefined;

  return {
    id: source.id,
    plateLabel: formatPlateNo(source.plateNo),
    title: title ?? null,
    collection: collection ?? null,
    year: source.year,
    status: source.status,
    room: source.room,
    thumbnailPath: source.thumbnailPath,
    completeness: {
      en: isArtworkLocaleComplete(source.translations.en),
      es: isArtworkLocaleComplete(source.translations.es),
    },
    view:
      source.status === "published" && slug
        ? { locale: slug.locale, slug: slug.value }
        : null,
  };
}

/** "EN ✓ · ES draft": a check for a complete language, the draft word otherwise. */
export function completenessLabel(
  completeness: Record<Locale, boolean>,
  draftWord: string,
): string {
  return LOCALES.map(
    (l) => `${l.toUpperCase()} ${completeness[l] ? "✓" : draftWord}`,
  ).join(" · ");
}
