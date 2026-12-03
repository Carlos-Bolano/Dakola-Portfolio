import type { Locale } from "@/shared/i18n/locale";

const INTL_LOCALE: Record<Locale, string> = { en: "en-US", es: "es-MX" };

/** "Thursday · November 26" / "Jueves · 26 de noviembre" (UTC day, as the design shows it). */
export function todayLabel(date: Date, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekday = part("weekday");
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const day = part("day");
  const month = part("month");
  return locale === "es"
    ? `${capitalized} · ${day} de ${month}`
    : `${capitalized} · ${month} ${day}`;
}

/** A whole number with thousands separators for the studio language. */
export function formatCount(value: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale]).format(value);
}

/** A `YYYY-MM-DD` UTC day, short: "Dec 3" / "3 dic". */
export function formatDay(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(/\.$/, "");
}
