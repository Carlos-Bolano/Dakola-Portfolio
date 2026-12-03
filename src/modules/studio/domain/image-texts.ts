import { LOCALES, type Locale } from "@/shared/i18n/locale";

/** Caption and alt text of one process or detail image, per language. */
export interface ImageTextsInput {
  readonly id: string;
  readonly en: { readonly caption: string; readonly alt: string };
  readonly es: { readonly caption: string; readonly alt: string };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CAPTION = 200;
const MAX_ALT = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks the untrusted per-image texts that travel with a save. */
export function validateImageTexts(
  raw: unknown,
): { ok: true; value: ImageTextsInput[] } | { ok: false } {
  if (!Array.isArray(raw)) return { ok: false };
  const value: ImageTextsInput[] = [];
  for (const entry of raw as unknown[]) {
    if (!isRecord(entry) || typeof entry.id !== "string") return { ok: false };
    if (!UUID.test(entry.id)) return { ok: false };
    const byLocale = {} as Record<Locale, { caption: string; alt: string }>;
    for (const locale of LOCALES) {
      const texts = entry[locale];
      if (
        !isRecord(texts) ||
        typeof texts.caption !== "string" ||
        typeof texts.alt !== "string"
      ) {
        return { ok: false };
      }
      const caption = texts.caption.trim();
      const alt = texts.alt.trim();
      if (caption.length > MAX_CAPTION || alt.length > MAX_ALT) {
        return { ok: false };
      }
      byLocale[locale] = { caption, alt };
    }
    value.push({ id: entry.id.toLowerCase(), ...byLocale });
  }
  return { ok: true, value };
}
