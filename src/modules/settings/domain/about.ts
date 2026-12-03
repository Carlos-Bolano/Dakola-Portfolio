import {
  isBlank,
  resolveFields,
  type ResolvedFields,
} from "@/shared/i18n/fallback";
import { otherLocale, type Locale } from "@/shared/i18n/locale";
import type { SettingsRecord } from "./settings";

export const ABOUT_FIELDS = [
  "aboutHeadline",
  "aboutArtist",
  "aboutApproach",
  "availableFor",
] as const;

export type AboutField = (typeof ABOUT_FIELDS)[number];

export interface AboutObsessions {
  readonly items: readonly string[];
  /** Set when the whole list was borrowed from the other language. */
  readonly lang?: Locale;
}

export interface ResolvedAbout {
  readonly text: ResolvedFields<AboutField>;
  readonly obsessions: AboutObsessions;
}

function cleaned(list: readonly string[] | undefined): string[] {
  return (list ?? []).filter((item) => !isBlank(item)).map((i) => i.trim());
}

/**
 * About copy for a language, per field with fallback to the other language.
 * The obsessions list is borrowed whole so two languages never mix in one list.
 */
export function resolveAbout(
  locale: Locale,
  translations: SettingsRecord["translations"],
): ResolvedAbout {
  const text = resolveFields(locale, translations, ABOUT_FIELDS);
  const own = cleaned(translations[locale]?.aboutObsessions);
  if (own.length > 0) return { text, obsessions: { items: own } };
  const fallback = otherLocale(locale);
  const other = cleaned(translations[fallback]?.aboutObsessions);
  if (other.length > 0) {
    return { text, obsessions: { items: other, lang: fallback } };
  }
  return { text, obsessions: { items: [] } };
}
