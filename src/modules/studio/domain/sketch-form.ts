import { ROOMS, type Room } from "@/shared/design-system/rooms";
import { RATIOS, type Ratio } from "@/shared/domain/ratio";
import { LOCALES, type Locale } from "@/shared/i18n/locale";

export interface SketchTexts {
  readonly caption: string;
  readonly alt: string;
}

export type SketchTextsByLocale = Record<Locale, SketchTexts>;

export type SketchErrorCode = "invalid" | "tooLong" | "required";

/** Keyed by field: `ratio`, `room`, `tape`, `published` or `<locale>.<field>`. */
export type SketchErrors = Partial<Record<string, SketchErrorCode>>;

export interface SketchDraft {
  readonly ratio: Ratio;
  readonly room: Room;
  readonly tape: boolean;
  readonly published: boolean;
  readonly translations: SketchTextsByLocale;
}

const MAX = { caption: 200, alt: 500 } as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Caption and alt text per language, trimmed and length-checked. */
export function validateSketchTexts(
  raw: unknown,
):
  | { ok: true; value: SketchTextsByLocale }
  | { ok: false; errors: SketchErrors } {
  const errors: Record<string, SketchErrorCode> = {};
  const value = {} as SketchTextsByLocale;
  for (const locale of LOCALES) {
    const source = isRecord(raw) ? raw[locale] : undefined;
    const texts: { caption: string; alt: string } = { caption: "", alt: "" };
    if (!isRecord(source)) {
      errors[locale] = "invalid";
      value[locale] = texts;
      continue;
    }
    for (const name of ["caption", "alt"] as const) {
      const field = source[name];
      if (typeof field !== "string") {
        errors[`${locale}.${name}`] = "invalid";
        continue;
      }
      const trimmed = field.trim();
      if (trimmed.length > MAX[name]) errors[`${locale}.${name}`] = "tooLong";
      texts[name] = trimmed;
    }
    value[locale] = texts;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

/** The full edit form of one sketch (a Server Action argument, so untrusted). */
export function validateSketchForm(
  raw: unknown,
): { ok: true; value: SketchDraft } | { ok: false; errors: SketchErrors } {
  if (!isRecord(raw)) return { ok: false, errors: { form: "invalid" } };
  const errors: Record<string, SketchErrorCode> = {};

  const ratio = raw.ratio;
  if (
    typeof ratio !== "string" ||
    !(RATIOS as readonly string[]).includes(ratio)
  ) {
    errors.ratio = "invalid";
  }
  const room = raw.room;
  if (
    typeof room !== "string" ||
    !(ROOMS as readonly string[]).includes(room)
  ) {
    errors.room = "invalid";
  }
  for (const key of ["tape", "published"] as const) {
    if (typeof raw[key] !== "boolean") errors[key] = "invalid";
  }
  const texts = validateSketchTexts(raw);
  if (!texts.ok) Object.assign(errors, texts.errors);

  if (Object.keys(errors).length > 0 || !texts.ok) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      ratio: ratio as Ratio,
      room: room as Room,
      tape: raw.tape as boolean,
      published: raw.published as boolean,
      translations: texts.value,
    },
  };
}
