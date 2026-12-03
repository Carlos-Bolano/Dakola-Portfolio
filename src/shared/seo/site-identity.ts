export interface SiteIdentity {
  /** Default and home title, and the suffix of every page title. */
  readonly title: string;
  /** Home description, and the default for pages without their own. */
  readonly description: string;
}

/**
 * The site title and description the artist saved in the studio settings for
 * one language; each empty field falls back to the built-in text.
 */
export function resolveSiteIdentity(
  translation:
    | { readonly siteTitle: string; readonly siteDescription: string }
    | undefined,
  fallback: SiteIdentity,
): SiteIdentity {
  return {
    title: translation?.siteTitle.trim() || fallback.title,
    description: translation?.siteDescription.trim() || fallback.description,
  };
}
