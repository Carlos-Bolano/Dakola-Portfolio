import type { Locale } from "./locale";

/**
 * Internal route (the folder under `app/[locale]`) to its public pathname per
 * locale. Spanish names come from the product spec; the design has none.
 */
export const PATHNAMES = {
  "/": { en: "/", es: "/" },
  "/collections": { en: "/collections", es: "/colecciones" },
  "/collections/[slug]": {
    en: "/collections/[slug]",
    es: "/colecciones/[slug]",
  },
  "/artwork/[slug]": { en: "/artwork/[slug]", es: "/obra/[slug]" },
  "/sketchbook": { en: "/sketchbook", es: "/cuaderno" },
  "/about": { en: "/about", es: "/sobre-mi" },
  "/contact": { en: "/contact", es: "/contacto" },
} as const satisfies Record<string, Record<Locale, string>>;

export type RoutePath = keyof typeof PATHNAMES;

/** Public URL path for a route in a locale, with params filled and encoded. */
export function localizedHref(
  locale: Locale,
  route: RoutePath,
  params: Record<string, string> = {},
): string {
  const pathname = PATHNAMES[route][locale].replace(
    /\[(\w+)\]/g,
    (_, name: string) => {
      const value = params[name];
      if (value === undefined) {
        throw new Error(`Missing param "${name}" for route ${route}`);
      }
      return encodeURIComponent(value);
    },
  );
  return pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
}
