import { isBlank } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";

export type DetailKey =
  "year" | "medium" | "tools" | "dimensions" | "collection" | "category";

export interface DetailRow {
  readonly key: DetailKey;
  readonly value: string;
  /** Set when the text was borrowed from the other language. */
  readonly lang?: Locale;
}

export type DetailInput = Partial<
  Record<DetailKey, string | number | null | undefined>
>;

const ORDER: readonly DetailKey[] = [
  "year",
  "medium",
  "tools",
  "dimensions",
  "collection",
  "category",
];

/** Rows of the Artwork details list, in design order, omitting empty fields. */
export function buildDetailRows(
  input: DetailInput,
  borrowed: Partial<Record<DetailKey, Locale>> = {},
): DetailRow[] {
  const rows: DetailRow[] = [];
  for (const key of ORDER) {
    const raw = input[key];
    if (raw === null || raw === undefined) continue;
    const value = String(raw);
    const lang = borrowed[key];
    if (!isBlank(value))
      rows.push(lang ? { key, value, lang } : { key, value });
  }
  return rows;
}
