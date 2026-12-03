export interface SiteUrlEnv {
  NEXT_PUBLIC_SITE_URL?: string | undefined;
  VERCEL_PROJECT_PRODUCTION_URL?: string | undefined;
  VERCEL_URL?: string | undefined;
}

const LOCAL_URL = "http://localhost:3000";

function normalize(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  return withScheme.replace(/\/+$/, "");
}

/**
 * Public origin of the site: the explicit setting, else Vercel's production
 * domain, else the deployment URL, else local development. No trailing slash.
 */
export function resolveSiteUrl(env: SiteUrlEnv): string {
  return (
    normalize(env.NEXT_PUBLIC_SITE_URL) ??
    normalize(env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalize(env.VERCEL_URL) ??
    LOCAL_URL
  );
}

/** The site origin for this process (server side). */
export function getSiteUrl(): string {
  return resolveSiteUrl({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  });
}
