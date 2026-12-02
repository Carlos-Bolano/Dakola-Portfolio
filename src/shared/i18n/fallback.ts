import { otherLocale, type Locale } from "./locale";

export type TranslationFields<K extends string> = Partial<
  Record<K, string | null | undefined>
>;

export type TranslationsByLocale<K extends string> = Partial<
  Record<Locale, TranslationFields<K> | undefined>
>;

export interface ResolvedFields<K extends string> {
  /** One string per field; empty string when neither locale has content. */
  readonly values: Record<K, string>;
  /** Fields that were taken from another locale, with the locale they came from. */
  readonly borrowed: Partial<Record<K, Locale>>;
  readonly borrowedFields: readonly K[];
}

export function isBlank(value: string | null | undefined): boolean {
  return value === null || value === undefined || value.trim() === "";
}

/**
 * Resolves each field independently for the requested locale. A blank field is
 * borrowed from the other locale and flagged so the UI can mark its language.
 */
export function resolveFields<K extends string>(
  requested: Locale,
  translations: TranslationsByLocale<K>,
  fields: readonly K[],
): ResolvedFields<K> {
  const fallback = otherLocale(requested);
  const values = {} as Record<K, string>;
  const borrowed: Partial<Record<K, Locale>> = {};
  const borrowedFields: K[] = [];

  for (const field of fields) {
    const own = translations[requested]?.[field];
    if (!isBlank(own)) {
      values[field] = own as string;
      continue;
    }
    const other = translations[fallback]?.[field];
    if (!isBlank(other)) {
      values[field] = other as string;
      borrowed[field] = fallback;
      borrowedFields.push(field);
      continue;
    }
    values[field] = "";
  }

  return { values, borrowed, borrowedFields };
}
