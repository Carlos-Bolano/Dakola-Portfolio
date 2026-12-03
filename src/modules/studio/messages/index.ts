import type { Locale } from "@/shared/i18n/locale";
import en from "./en.json";
import es from "./es.json";

/** Studio UI copy. The artist's language is independent of the public site. */
export type StudioMessages = typeof en;

const MESSAGES: Record<Locale, StudioMessages> = { en, es };

export function getStudioMessages(locale: Locale): StudioMessages {
  return MESSAGES[locale];
}

/** Fills `{name}` placeholders. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}
