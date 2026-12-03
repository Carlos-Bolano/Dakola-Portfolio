import type {
  ArtworkStatus,
  ImageKind,
} from "@/modules/artworks/domain/artwork";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import {
  emptyArtworkForm,
  type ArtworkFormInput,
  type LocaleFields,
} from "./artwork-form";

/** The artwork columns the editor shows. */
export interface EditorArtworkRow {
  readonly plateNo: number;
  readonly year: number | null;
  readonly collectionId: string | null;
  readonly dimensions: string | null;
  readonly status: ArtworkStatus;
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
}

/** Stored values as the strings and switches of the form. */
export function toArtworkForm(
  artwork: EditorArtworkRow,
  translations: Partial<Record<Locale, LocaleFields>>,
): ArtworkFormInput {
  const blank = emptyArtworkForm();
  const en = translations.en ?? blank.en;
  const storedEs = translations.es ?? blank.es;
  // Saving an English-only draft stores the English slug for Spanish too (a
  // row needs one). Without Spanish text that is a placeholder, not a choice:
  // show it empty so typing the Spanish title suggests its own slug.
  const esStarted = storedEs.title.trim() !== "";
  const es =
    !esStarted && storedEs.slug === en.slug
      ? { ...storedEs, slug: "" }
      : storedEs;
  return {
    plateNo: String(artwork.plateNo),
    year: artwork.year === null ? "" : String(artwork.year),
    collectionId: artwork.collectionId ?? "",
    dimensions: artwork.dimensions ?? "",
    status: artwork.status,
    showProcess: artwork.showProcess,
    showInspiration: artwork.showInspiration,
    showArtistNote: artwork.showArtistNote,
    downloadsEnabled: artwork.downloadsEnabled,
    // Shared only when Spanish has text and chose the very same slug as English.
    sharedSlug: esStarted && es.slug === en.slug,
    en,
    es,
  };
}

export type EditorImageKind = Exclude<ImageKind, "sketch">;

export interface EditorImageTexts {
  readonly caption: string;
  readonly alt: string;
}

/** One picture of an artwork as the editor lists it. */
export interface EditorImage {
  readonly id: string;
  readonly kind: EditorImageKind;
  readonly sort: number;
  /** Width in pixels mapped to a public path. */
  readonly variants: Readonly<Record<string, string>>;
  readonly width: number | null;
  readonly height: number | null;
  readonly texts: Record<Locale, EditorImageTexts>;
}

export function toEditorImage(row: {
  id: string;
  kind: EditorImageKind;
  sort: number;
  variants: unknown;
  width: number | null;
  height: number | null;
  translations: readonly {
    locale: Locale;
    caption: string;
    alt: string;
  }[];
}): EditorImage {
  const variants: Record<string, string> = {};
  if (typeof row.variants === "object" && row.variants !== null) {
    for (const [width, path] of Object.entries(row.variants)) {
      if (typeof path === "string") variants[width] = path;
    }
  }
  const texts = {} as Record<Locale, EditorImageTexts>;
  for (const locale of LOCALES) {
    const own = row.translations.find((t) => t.locale === locale);
    texts[locale] = { caption: own?.caption ?? "", alt: own?.alt ?? "" };
  }
  return {
    id: row.id,
    kind: row.kind,
    sort: row.sort,
    variants,
    width: row.width,
    height: row.height,
    texts,
  };
}

/**
 * The server's list of pictures (order, files) with the texts the artist has
 * typed but not saved yet kept for images the form already knew.
 */
export function mergeImageTexts(
  current: readonly EditorImage[],
  fresh: readonly EditorImage[],
): EditorImage[] {
  const known = new Map(current.map((image) => [image.id, image]));
  return fresh.map((image) => {
    const existing = known.get(image.id);
    return existing ? { ...image, texts: existing.texts } : image;
  });
}

/**
 * The slugs to show after a save. The store falls back to the English slug for
 * a Spanish row that has no text yet (a row needs a slug); that placeholder is
 * not shown, so the Spanish title can still suggest its own slug.
 */
export function slugsAfterSave(
  form: Pick<ArtworkFormInput, "sharedSlug" | "es">,
  stored: Record<Locale, string>,
): Record<Locale, string> {
  const placeholder =
    !form.sharedSlug &&
    form.es.title.trim() === "" &&
    form.es.slug.trim() === "" &&
    stored.es === stored.en;
  return { en: stored.en, es: placeholder ? "" : stored.es };
}
