import type { ArtworkStatus } from "@/modules/artworks/domain/artwork";
import type { Room } from "@/shared/design-system/rooms";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import {
  validateArtworkForm,
  type FormErrorCode,
} from "../domain/artwork-form";
import { validateImageTexts } from "../domain/image-texts";
import {
  missingForPublish,
  type PublishRequirement,
} from "../domain/publish-readiness";
import {
  UniqueConflictError,
  type ArtworkEditorStore,
  type ArtworkFields,
} from "./ports";

export interface SaveArtworkDeps {
  readonly store: ArtworkEditorStore;
  /** Short random text for the placeholder slug of a draft with no title. */
  readonly randomSuffix: () => string;
  readonly now: () => Date;
  /** The room color of a new artwork, from its plate number. */
  readonly roomFor: (plateNo: number) => Room;
}

export interface SaveArtworkInput {
  /** Null creates a new artwork. */
  readonly id: string | null;
  /** Untrusted: validated here. */
  readonly form: unknown;
  readonly imageTexts: unknown;
}

export type SaveErrors = Partial<Record<string, FormErrorCode | "taken">>;

export type SaveArtworkResult =
  | {
      readonly ok: true;
      readonly id: string;
      readonly created: boolean;
      readonly status: ArtworkStatus;
      /** The slugs that were stored (typed, suggested or fallback). */
      readonly slugs: Record<Locale, string>;
    }
  | {
      readonly ok: false;
      readonly kind: "invalid";
      readonly errors: SaveErrors;
    }
  | {
      readonly ok: false;
      readonly kind: "incomplete";
      readonly missing: PublishRequirement[];
    }
  | { readonly ok: false; readonly kind: "notFound" };

/**
 * Validates and stores the editor form. Publishing needs a complete English
 * text and a main image with alt text; anything else saves as a draft.
 * Nothing is written when the form is invalid, incomplete for publishing, or
 * would reuse a slug or plate number.
 */
export async function saveArtwork(
  deps: SaveArtworkDeps,
  input: SaveArtworkInput,
): Promise<SaveArtworkResult> {
  const { store } = deps;
  const parsed = validateArtworkForm(input.form);
  if (!parsed.ok) return { ok: false, kind: "invalid", errors: parsed.errors };
  const texts = validateImageTexts(input.imageTexts);
  if (!texts.ok) {
    return { ok: false, kind: "invalid", errors: { imageTexts: "invalid" } };
  }
  const draft = parsed.value;

  const existing = input.id ? await store.findArtwork(input.id) : null;
  if (input.id && !existing) return { ok: false, kind: "notFound" };

  if (draft.status === "published") {
    const missing = missingForPublish({
      en: draft.translations.en,
      hasMainImage: existing?.hasMainImage ?? false,
    });
    if (missing.length > 0) return { ok: false, kind: "incomplete", missing };
  }

  // A draft with no title and no slug still needs a slug to exist.
  const enSlug =
    draft.translations.en.slug || `draft-${deps.randomSuffix().toLowerCase()}`;
  const translations = {
    en: { ...draft.translations.en, slug: enSlug },
    es: {
      ...draft.translations.es,
      slug: draft.translations.es.slug || enSlug,
    },
  };

  const storedSlugs = { en: translations.en.slug, es: translations.es.slug };
  const errors: Record<string, "taken"> = {};
  for (const locale of LOCALES) {
    const owner = await store.slugOwner(locale, translations[locale].slug);
    if (owner && owner !== input.id) errors[`${locale}.slug`] = "taken";
  }
  if (draft.plateNo !== null) {
    const owner = await store.plateOwner(draft.plateNo);
    if (owner && owner !== input.id) errors.plateNo = "taken";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, kind: "invalid", errors };
  }

  const publishedAt =
    draft.status === "published"
      ? (existing?.publishedAt ?? deps.now().toISOString())
      : (existing?.publishedAt ?? null);
  const fieldsWithoutPlate = {
    year: draft.year,
    collectionId: draft.collectionId,
    dimensions: draft.dimensions,
    status: draft.status,
    publishedAt,
    showProcess: draft.showProcess,
    showInspiration: draft.showInspiration,
    showArtistNote: draft.showArtistNote,
    downloadsEnabled: draft.downloadsEnabled,
  };

  try {
    if (!existing || !input.id) {
      const plateNo = draft.plateNo ?? (await store.nextPlateNo());
      const fields: ArtworkFields = { ...fieldsWithoutPlate, plateNo };
      const id = await store.create({
        fields,
        room: deps.roomFor(plateNo),
        sort: await store.nextSort(),
        translations,
      });
      return {
        ok: true,
        id,
        created: true,
        status: draft.status,
        slugs: storedSlugs,
      };
    }
    // A cleared plate number keeps the artwork's current one.
    const plateNo = draft.plateNo ?? existing.plateNo;
    await store.update(input.id, {
      fields: { ...fieldsWithoutPlate, plateNo },
      translations,
    });
    await store.saveImageTexts(input.id, texts.value);
    return {
      ok: true,
      id: input.id,
      created: false,
      status: draft.status,
      slugs: storedSlugs,
    };
  } catch (error) {
    if (error instanceof UniqueConflictError) {
      return { ok: false, kind: "invalid", errors: { form: "taken" } };
    }
    throw error;
  }
}
