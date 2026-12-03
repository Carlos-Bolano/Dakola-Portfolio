import type { DbClient } from "@/shared/supabase/types";
import { byLocale } from "@/shared/supabase/collect";
import { LOCALES, otherLocale, type Locale } from "@/shared/i18n/locale";
import {
  UniqueConflictError,
  type ArtworkEditorStore,
  type ArtworkFields,
} from "../application/ports";
import {
  emptyArtworkForm,
  type ArtworkFormInput,
  type LocaleFields,
} from "../domain/artwork-form";
import {
  toArtworkForm,
  toEditorImage,
  type EditorImage,
  type EditorImageKind,
} from "../domain/editor-model";

const UNIQUE_VIOLATION = "23505";

function rethrow(error: { code?: string }): never {
  if (error.code === UNIQUE_VIOLATION) throw new UniqueConflictError();
  throw error;
}

function artworkColumns(fields: ArtworkFields) {
  return {
    plate_no: fields.plateNo,
    year: fields.year,
    collection_id: fields.collectionId,
    dimensions: fields.dimensions,
    status: fields.status,
    published_at: fields.publishedAt,
    show_process: fields.showProcess,
    show_inspiration: fields.showInspiration,
    show_artist_note: fields.showArtistNote,
    downloads_enabled: fields.downloadsEnabled,
  };
}

function translationRows(
  artworkId: string,
  translations: Record<Locale, LocaleFields>,
) {
  return LOCALES.map((locale) => {
    const t = translations[locale];
    return {
      artwork_id: artworkId,
      locale,
      title: t.title,
      slug: t.slug,
      description: t.description,
      story: t.story,
      inspiration: t.inspiration,
      artist_note: t.artistNote,
      alt: t.alt,
      category: t.category,
      medium: t.medium,
      tools: t.tools,
    };
  });
}

/** Saves the editor form with the artist session (RLS). */
export function createSupabaseArtworkEditorStore(
  db: DbClient,
): ArtworkEditorStore {
  async function highest(column: "plate_no" | "sort"): Promise<number> {
    const { data, error } = await db
      .from("artworks")
      .select("plate_no, sort")
      .order(column, { ascending: false })
      .limit(1);
    if (error) throw error;
    return data[0]?.[column] ?? 0;
  }

  return {
    async findArtwork(id) {
      const { data, error } = await db
        .from("artworks")
        .select(
          "plate_no, status, published_at, downloads_enabled, images(kind)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        plateNo: data.plate_no,
        status: data.status,
        publishedAt: data.published_at,
        downloadsEnabled: data.downloads_enabled,
        hasMainImage: data.images.some((image) => image.kind === "main"),
      };
    },
    async nextPlateNo() {
      return (await highest("plate_no")) + 1;
    },
    async nextSort() {
      return (await highest("sort")) + 1;
    },
    async slugOwner(locale, slug) {
      const { data, error } = await db
        .from("artwork_translations")
        .select("artwork_id")
        .eq("locale", locale)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data?.artwork_id ?? null;
    },
    async plateOwner(plateNo) {
      const { data, error } = await db
        .from("artworks")
        .select("id")
        .eq("plate_no", plateNo)
        .maybeSingle();
      if (error) throw error;
      return data?.id ?? null;
    },
    async create({ fields, room, sort, translations }) {
      const { data, error } = await db
        .from("artworks")
        .insert({ ...artworkColumns(fields), room, sort })
        .select("id")
        .single();
      if (error) rethrow(error);
      const id = data.id;
      const inserted = await db
        .from("artwork_translations")
        .insert(translationRows(id, translations));
      if (inserted.error) {
        // No half-made artwork: undo the row, then report the original problem.
        await db.from("artworks").delete().eq("id", id);
        rethrow(inserted.error);
      }
      return id;
    },
    async update(id, { fields, translations }) {
      const updated = await db
        .from("artworks")
        .update(artworkColumns(fields))
        .eq("id", id);
      if (updated.error) rethrow(updated.error);
      const upserted = await db
        .from("artwork_translations")
        .upsert(translationRows(id, translations), {
          onConflict: "artwork_id,locale",
        });
      if (upserted.error) rethrow(upserted.error);
    },
    async saveImageTexts(artworkId, texts) {
      if (texts.length === 0) return;
      // Only images that belong to this artwork can be written.
      const { data, error } = await db
        .from("images")
        .select("id")
        .eq("artwork_id", artworkId)
        .in(
          "id",
          texts.map((t) => t.id),
        );
      if (error) throw error;
      const owned = new Set(data.map((row) => row.id));
      const rows = texts
        .filter((t) => owned.has(t.id))
        .flatMap((t) =>
          LOCALES.map((locale) => ({
            image_id: t.id,
            locale,
            caption: t[locale].caption,
            alt: t[locale].alt,
          })),
        );
      if (rows.length === 0) return;
      const result = await db
        .from("image_translations")
        .upsert(rows, { onConflict: "image_id,locale" });
      if (result.error) throw result.error;
    },
  };
}

export interface CollectionOption {
  readonly id: string;
  /** Name in the studio language, else the other language. */
  readonly name: string;
}

export interface LoadedEditor {
  readonly id: string | null;
  readonly form: ArtworkFormInput;
  readonly images: EditorImage[];
  /** Plate number a new artwork would get. */
  readonly suggestedPlateNo: number;
  readonly collections: CollectionOption[];
}

interface ImageRowWithTexts {
  id: string;
  kind: string;
  sort: number;
  variants: unknown;
  width: number | null;
  height: number | null;
  image_translations: { locale: Locale; caption: string; alt: string }[];
}

const IMAGE_COLUMNS =
  "id, kind, sort, variants, width, height, image_translations(locale, caption, alt)";

function toEditorImages(rows: readonly ImageRowWithTexts[]): EditorImage[] {
  return rows
    .filter((row) => row.kind !== "sketch")
    .map((row) =>
      toEditorImage({
        id: row.id,
        kind: row.kind as EditorImageKind,
        sort: row.sort,
        variants: row.variants,
        width: row.width,
        height: row.height,
        translations: row.image_translations,
      }),
    )
    .sort((a, b) => a.sort - b.sort);
}

/** The current pictures of an artwork. */
export async function listEditorImages(
  db: DbClient,
  artworkId: string,
): Promise<EditorImage[]> {
  const { data, error } = await db
    .from("images")
    .select(IMAGE_COLUMNS)
    .eq("artwork_id", artworkId);
  if (error) throw error;
  return toEditorImages(data);
}

async function loadCollections(
  db: DbClient,
  uiLocale: Locale,
): Promise<CollectionOption[]> {
  const { data, error } = await db
    .from("collections")
    .select("id, display_order, collection_translations(locale, name)")
    .order("display_order");
  if (error) throw error;
  return data.map((row) => {
    const names = byLocale(row.collection_translations);
    return {
      id: row.id,
      name: names[uiLocale]?.name || names[otherLocale(uiLocale)]?.name || "—",
    };
  });
}

/** Everything the editor needs; `id` null is a new artwork. Null when the id is unknown. */
export async function loadArtworkEditor(
  db: DbClient,
  id: string | null,
  uiLocale: Locale,
): Promise<LoadedEditor | null> {
  const collections = await loadCollections(db, uiLocale);
  const { data: maxRow, error: maxError } = await db
    .from("artworks")
    .select("plate_no")
    .order("plate_no", { ascending: false })
    .limit(1);
  if (maxError) throw maxError;
  const suggestedPlateNo = (maxRow[0]?.plate_no ?? 0) + 1;

  if (id === null) {
    return {
      id: null,
      form: { ...emptyArtworkForm(), plateNo: String(suggestedPlateNo) },
      images: [],
      suggestedPlateNo,
      collections,
    };
  }

  const { data, error } = await db
    .from("artworks")
    .select(`*, artwork_translations(*), images(${IMAGE_COLUMNS})`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const rows = byLocale(data.artwork_translations);
  const toFields = (
    row: (typeof data.artwork_translations)[number] | undefined,
  ): LocaleFields | undefined =>
    row && {
      title: row.title,
      slug: row.slug,
      description: row.description,
      story: row.story,
      inspiration: row.inspiration,
      artistNote: row.artist_note,
      alt: row.alt,
      category: row.category,
      medium: row.medium,
      tools: row.tools,
    };
  const en = toFields(rows.en);
  const es = toFields(rows.es);

  return {
    id: data.id,
    form: toArtworkForm(
      {
        plateNo: data.plate_no,
        year: data.year,
        collectionId: data.collection_id,
        dimensions: data.dimensions,
        status: data.status,
        showProcess: data.show_process,
        showInspiration: data.show_inspiration,
        showArtistNote: data.show_artist_note,
        downloadsEnabled: data.downloads_enabled,
      },
      { ...(en && { en }), ...(es && { es }) },
    ),
    images: toEditorImages(data.images),
    suggestedPlateNo,
    collections,
  };
}
