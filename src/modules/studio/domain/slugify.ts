const MAX_LENGTH = 80;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * A URL slug from free text: accents stripped (ñ becomes n), apostrophes and
 * quotes dropped, everything else that is not a letter or digit becomes one
 * hyphen. Empty when nothing usable is left.
 */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/['’‘`´"“”]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > MAX_LENGTH
    ? slug.slice(0, MAX_LENGTH).replace(/-+$/, "")
    : slug;
}

export function isValidSlug(slug: string): boolean {
  return slug.length <= MAX_LENGTH && SLUG.test(slug);
}
