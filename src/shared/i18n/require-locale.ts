import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./locale";

/** Narrows a raw `[locale]` param; unknown languages are a 404. */
export function requireLocale(value: string): Locale {
  if (!isLocale(value)) notFound();
  return value;
}

/** Route params may arrive percent-encoded; slugs are stored decoded. */
export function decodeSlug(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
