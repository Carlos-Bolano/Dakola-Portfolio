import type { Locale } from "@/shared/i18n/locale";

/** Groups rows that carry a `locale` into a partial map by locale. */
export function byLocale<T extends { locale: Locale }>(
  rows: readonly T[],
): Partial<Record<Locale, T>> {
  const result: Partial<Record<Locale, T>> = {};
  for (const row of rows) result[row.locale] = row;
  return result;
}
