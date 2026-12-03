import type { ArtworkStatus } from "@/modules/artworks/domain/artwork";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { slugify } from "./slugify";

/** Text the artist writes per language (everything an `artwork_translations` row holds). */
export interface LocaleFields {
  readonly title: string;
  readonly slug: string;
  readonly description: string;
  readonly story: string;
  readonly inspiration: string;
  readonly artistNote: string;
  readonly alt: string;
  readonly category: string;
  readonly medium: string;
  readonly tools: string;
}

export type LocaleFieldName = keyof LocaleFields;

/** The editor form exactly as the browser holds it: strings and switches. */
export interface ArtworkFormInput {
  readonly plateNo: string;
  readonly year: string;
  readonly collectionId: string;
  readonly dimensions: string;
  readonly status: ArtworkStatus;
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
  /** Spanish reuses the English slug. */
  readonly sharedSlug: boolean;
  readonly en: LocaleFields;
  readonly es: LocaleFields;
}

/** A validated form: numbers parsed, text trimmed, slugs resolved. */
export interface ArtworkDraft {
  readonly plateNo: number | null;
  readonly year: number | null;
  readonly collectionId: string | null;
  readonly dimensions: string | null;
  readonly status: ArtworkStatus;
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
  readonly translations: Record<Locale, LocaleFields>;
}

export type FormErrorCode = "invalid" | "tooLong" | "slugFormat";

/** Keyed by field: `year`, `plateNo`, `collectionId`, `status` or `<locale>.<field>`. */
export type FormErrors = Partial<Record<string, FormErrorCode>>;

export type ArtworkFormResult =
  | { readonly ok: true; readonly value: ArtworkDraft }
  | { readonly ok: false; readonly errors: FormErrors };

const EMPTY_LOCALE: LocaleFields = {
  title: "",
  slug: "",
  description: "",
  story: "",
  inspiration: "",
  artistNote: "",
  alt: "",
  category: "",
  medium: "",
  tools: "",
};

export function emptyArtworkForm(): ArtworkFormInput {
  return {
    plateNo: "",
    year: "",
    collectionId: "",
    dimensions: "",
    status: "draft",
    showProcess: true,
    showInspiration: true,
    showArtistNote: false,
    downloadsEnabled: false,
    sharedSlug: false,
    en: { ...EMPTY_LOCALE },
    es: { ...EMPTY_LOCALE },
  };
}

export const LOCALE_FIELD_NAMES = Object.keys(
  EMPTY_LOCALE,
) as LocaleFieldName[];

const MAX_LENGTH: Record<LocaleFieldName, number> = {
  title: 200,
  slug: 200,
  description: 600,
  story: 10_000,
  inspiration: 5_000,
  artistNote: 5_000,
  alt: 500,
  category: 200,
  medium: 200,
  tools: 200,
};
const MAX_DIMENSIONS = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function wholeNumber(
  text: string,
  min: number,
  max: number,
): number | null | "invalid" {
  if (text === "") return null;
  if (!/^\d+$/.test(text)) return "invalid";
  const value = Number(text);
  return value >= min && value <= max ? value : "invalid";
}

/**
 * Checks an unknown value (a Server Action argument is untrusted) and turns it
 * into a draft. Slugs are cleaned rather than rejected; only a typed slug with
 * nothing usable left is an error. A blank English slug stays blank here: the
 * save use case fills it in when the title gives nothing either.
 */
export function validateArtworkForm(raw: unknown): ArtworkFormResult {
  const errors: Record<string, FormErrorCode> = {};
  if (!isRecord(raw)) return { ok: false, errors: { form: "invalid" } };

  const text = (key: string, max: number, path = key): string => {
    const value = raw[key];
    if (typeof value !== "string") {
      errors[path] = "invalid";
      return "";
    }
    const trimmed = value.trim();
    if (trimmed.length > max) errors[path] = "tooLong";
    return trimmed;
  };
  const flag = (key: string): boolean => {
    const value = raw[key];
    if (typeof value !== "boolean") {
      errors[key] = "invalid";
      return false;
    }
    return value;
  };

  const plateNo = wholeNumber(text("plateNo", 9), 1, 999_999);
  if (plateNo === "invalid") errors.plateNo = "invalid";
  const year = wholeNumber(text("year", 5), 1000, 9999);
  if (year === "invalid") errors.year = "invalid";
  const collectionText = text("collectionId", 36);
  if (collectionText !== "" && !UUID.test(collectionText)) {
    errors.collectionId = "invalid";
  }
  const dimensions = text("dimensions", MAX_DIMENSIONS);

  const status = raw.status;
  if (status !== "draft" && status !== "published") errors.status = "invalid";

  const showProcess = flag("showProcess");
  const showInspiration = flag("showInspiration");
  const showArtistNote = flag("showArtistNote");
  const downloadsEnabled = flag("downloadsEnabled");
  const sharedSlug = flag("sharedSlug");

  const fields = {} as Record<Locale, Record<LocaleFieldName, string>>;
  for (const locale of LOCALES) {
    const source = raw[locale];
    fields[locale] = { ...EMPTY_LOCALE };
    if (!isRecord(source)) {
      errors[locale] = "invalid";
      continue;
    }
    for (const name of LOCALE_FIELD_NAMES) {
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

  // Slugs: typed text is cleaned up; the title is the suggestion when blank.
  const typedEn = fields.en.slug;
  const enSlug = slugify(typedEn !== "" ? typedEn : fields.en.title);
  if (typedEn !== "" && enSlug === "") errors["en.slug"] = "slugFormat";
  let esSlug: string;
  if (sharedSlug) {
    esSlug = enSlug;
  } else {
    const typedEs = fields.es.slug;
    esSlug = slugify(typedEs !== "" ? typedEs : fields.es.title);
    if (typedEs !== "" && esSlug === "") errors["es.slug"] = "slugFormat";
    if (esSlug === "") esSlug = enSlug;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      plateNo: plateNo as number | null,
      year: year as number | null,
      collectionId: collectionText === "" ? null : collectionText.toLowerCase(),
      dimensions: dimensions === "" ? null : dimensions,
      status: status as ArtworkStatus,
      showProcess,
      showInspiration,
      showArtistNote,
      downloadsEnabled,
      translations: {
        en: { ...fields.en, slug: enSlug },
        es: { ...fields.es, slug: esSlug },
      },
    },
  };
}
