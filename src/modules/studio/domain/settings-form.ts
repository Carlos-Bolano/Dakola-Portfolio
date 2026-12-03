import { LOCALES, isLocale, type Locale } from "@/shared/i18n/locale";

/** Per-language settings text (columns of `settings_translations`). */
export interface SettingsLocaleFields {
  readonly tagline: string;
  readonly siteTitle: string;
  readonly siteDescription: string;
  readonly contactEmail: string;
}

export type SettingsLocaleFieldName = keyof SettingsLocaleFields;

/** The settings form exactly as the browser holds it. */
export interface SettingsFormInput {
  readonly artistName: string;
  readonly instagram: string;
  readonly defaultLocale: Locale;
  readonly en: SettingsLocaleFields;
  readonly es: SettingsLocaleFields;
}

export interface SettingsDraft {
  readonly artistName: string;
  /** Stored as `@handle`, or null when blank. */
  readonly instagram: string | null;
  readonly defaultLocale: Locale;
  readonly translations: Record<Locale, SettingsLocaleFields>;
}

export type SettingsErrorCode = "required" | "invalid" | "tooLong";

/** Keyed by field: `artistName`, `instagram`, `defaultLocale` or `<locale>.<field>`. */
export type SettingsErrors = Partial<Record<string, SettingsErrorCode>>;

export type SettingsFormResult =
  | { readonly ok: true; readonly value: SettingsDraft }
  | { readonly ok: false; readonly errors: SettingsErrors };

const HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A handle (`@name`, `name`) or an instagram.com profile link, as `@name`.
 * Null when blank, "invalid" for anything that is not an Instagram handle.
 */
export function normalizeInstagram(input: string): string | null | "invalid" {
  const text = input.trim();
  if (text === "") return null;
  let handle = text;
  const link = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#\s]*)/i.exec(
    text,
  );
  if (link) handle = link[1] ?? "";
  else if (/^https?:\/\//i.test(text) || text.includes("/")) return "invalid";
  handle = handle.replace(/^@/, "");
  return HANDLE.test(handle) ? `@${handle}` : "invalid";
}

const MAX_LENGTH: Record<SettingsLocaleFieldName, number> = {
  tagline: 200,
  siteTitle: 200,
  siteDescription: 500,
  contactEmail: 320,
};
const FIELD_NAMES = Object.keys(MAX_LENGTH) as SettingsLocaleFieldName[];
const MAX_NAME = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks an unknown value (a Server Action argument is untrusted). */
export function validateSettingsForm(raw: unknown): SettingsFormResult {
  const errors: Record<string, SettingsErrorCode> = {};
  if (!isRecord(raw)) return { ok: false, errors: { form: "invalid" } };

  let artistName = "";
  if (typeof raw.artistName !== "string") {
    errors.artistName = "invalid";
  } else {
    artistName = raw.artistName.trim();
    if (artistName === "") errors.artistName = "required";
    else if (artistName.length > MAX_NAME) errors.artistName = "tooLong";
  }

  let instagram: string | null = null;
  if (typeof raw.instagram !== "string") {
    errors.instagram = "invalid";
  } else {
    const normalized = normalizeInstagram(raw.instagram);
    if (normalized === "invalid") errors.instagram = "invalid";
    else instagram = normalized;
  }

  if (!isLocale(raw.defaultLocale)) errors.defaultLocale = "invalid";

  const translations = {} as Record<Locale, SettingsLocaleFields>;
  for (const locale of LOCALES) {
    const source = raw[locale];
    const fields: Record<SettingsLocaleFieldName, string> = {
      tagline: "",
      siteTitle: "",
      siteDescription: "",
      contactEmail: "",
    };
    if (!isRecord(source)) {
      errors[locale] = "invalid";
    } else {
      for (const name of FIELD_NAMES) {
        const value = source[name];
        if (typeof value !== "string") {
          errors[`${locale}.${name}`] = "invalid";
          continue;
        }
        const trimmed = value.trim();
        if (trimmed.length > MAX_LENGTH[name]) {
          errors[`${locale}.${name}`] = "tooLong";
        } else if (
          name === "contactEmail" &&
          trimmed !== "" &&
          !EMAIL.test(trimmed)
        ) {
          errors[`${locale}.${name}`] = "invalid";
        }
        fields[name] = trimmed;
      }
    }
    translations[locale] = fields;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      artistName,
      instagram,
      defaultLocale: raw.defaultLocale as Locale,
      translations,
    },
  };
}
