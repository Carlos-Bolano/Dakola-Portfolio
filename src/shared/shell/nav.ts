import type { RoutePath } from "@/shared/i18n/routes";

export const NAV_ITEMS = [
  { key: "collections", route: "/collections" },
  { key: "sketchbook", route: "/sketchbook" },
  { key: "about", route: "/about" },
  { key: "contact", route: "/contact" },
] as const satisfies readonly { key: string; route: RoutePath }[];

export type NavKey = (typeof NAV_ITEMS)[number]["key"];

/** Which nav item a page belongs to (collection and artwork pages sit under Collections). */
const SECTION_OF: Partial<Record<RoutePath, NavKey>> = {
  "/collections": "collections",
  "/collections/[slug]": "collections",
  "/artwork/[slug]": "collections",
  "/sketchbook": "sketchbook",
  "/about": "about",
  "/contact": "contact",
};

/** `pathname` is the internal route (e.g. `/artwork/[slug]`), not the public URL. */
export function isNavActive(key: NavKey, pathname: string): boolean {
  return SECTION_OF[pathname as RoutePath] === key;
}

/** Profile URL from a stored handle (`@name`, `name`) or a full URL. */
export function instagramUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://instagram.com/${trimmed.replace(/^@/, "")}`;
}

/** Display handle (`@name`) from a stored handle or profile URL. */
export function instagramHandle(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    const name = /instagram\.com\/([^/?#]+)/i.exec(trimmed)?.[1];
    return name ? `@${name}` : null;
  }
  return `@${trimmed.replace(/^@/, "")}`;
}
