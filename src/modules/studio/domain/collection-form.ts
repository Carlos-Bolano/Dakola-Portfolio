import { ROOMS, type Room } from "@/shared/design-system/rooms";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { slugify } from "./slugify";

/** Text the artist writes per language (a `collection_translations` row). */
export interface CollectionLocaleFields {
  readonly name: string;
  readonly slug: string;
  readonly description: string;
}

export type CollectionLocaleFieldName = keyof CollectionLocaleFields;

/** The collection editor form exactly as the browser holds it. */
export interface CollectionFormInput {
  readonly room: string;
  /** An artwork id, or "" for the automatic cover. */
  readonly coverArtworkId: string;
  readonly en: CollectionLocaleFields;
  readonly es: CollectionLocaleFields;
}

/** A validated form: text trimmed, slugs resolved, room and cover checked. */
export interface CollectionDraft {
  readonly room: Room;
  readonly coverArtworkId: string | null;
  readonly translations: Record<Locale, CollectionLocaleFields>;
}

export type CollectionFormErrorCode =
  "required" | "invalid" | "tooLong" | "slugFormat";

/** Keyed by field: `room`, `coverArtworkId` or `<locale>.<field>`. */
export type CollectionFormErrors = Partial<
  Record<string, CollectionFormErrorCode>
>;

export type CollectionFormResult =
  | { readonly ok: true; readonly value: CollectionDraft }
  | { readonly ok: false; readonly errors: CollectionFormErrors };

const EMPTY_LOCALE: CollectionLocaleFields = {
  name: "",
  slug: "",
  description: "",
};

export function emptyCollectionForm(): CollectionFormInput {
  return {
    room: "petrol",
    coverArtworkId: "",
    en: { ...EMPTY_LOCALE },
    es: { ...EMPTY_LOCALE },
  };
}

const FIELD_NAMES = Object.keys(EMPTY_LOCALE) as CollectionLocaleFieldName[];

const MAX_LENGTH: Record<CollectionLocaleFieldName, number> = {
  name: 200,
  slug: 200,
  description: 600,
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Checks an unknown value (a Server Action argument is untrusted) and turns it
 * into a draft. Slugs are cleaned rather than rejected; only a typed slug with
 * nothing usable left is an error. Spanish may be left empty: its slug then
 * reuses the English one and visitors read the English text.
 */
export function validateCollectionForm(raw: unknown): CollectionFormResult {
  const errors: Record<string, CollectionFormErrorCode> = {};
  if (!isRecord(raw)) return { ok: false, errors: { form: "invalid" } };

  const room = raw.room;
  if (
    typeof room !== "string" ||
    !(ROOMS as readonly string[]).includes(room)
  ) {
    errors.room = "invalid";
  }
  const coverRaw = raw.coverArtworkId;
  let cover = "";
  if (typeof coverRaw !== "string") {
    errors.coverArtworkId = "invalid";
  } else {
    cover = coverRaw.trim();
    if (cover !== "" && !UUID.test(cover)) errors.coverArtworkId = "invalid";
  }

  const fields = {} as Record<
    Locale,
    Record<CollectionLocaleFieldName, string>
  >;
  for (const locale of LOCALES) {
    const source = raw[locale];
    fields[locale] = { ...EMPTY_LOCALE };
    if (!isRecord(source)) {
      errors[locale] = "invalid";
      continue;
    }
    for (const name of FIELD_NAMES) {
      const value = source[name];
      if (typeof value !== "string") {
        errors[`${locale}.${name}`] = "invalid";
        continue;
      }
      const trimmed = value.trim();
      if (trimmed.length > MAX_LENGTH[name]) {
        errors[`${locale}.${name}`] = "tooLong";
      }
      fields[locale][name] = trimmed;
    }
  }
  if (fields.en.name === "" && !errors["en.name"]) {
    errors["en.name"] = "required";
  }

  const typedEn = fields.en.slug;
  const enSlug = slugify(typedEn !== "" ? typedEn : fields.en.name);
  if (typedEn !== "" && enSlug === "") errors["en.slug"] = "slugFormat";
  const typedEs = fields.es.slug;
  let esSlug = slugify(typedEs !== "" ? typedEs : fields.es.name);
  if (typedEs !== "" && esSlug === "") errors["es.slug"] = "slugFormat";
  if (esSlug === "") esSlug = enSlug;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      room: room as Room,
      coverArtworkId: cover === "" ? null : cover.toLowerCase(),
      translations: {
        en: { ...fields.en, slug: enSlug },
        es: { ...fields.es, slug: esSlug },
      },
    },
  };
}
