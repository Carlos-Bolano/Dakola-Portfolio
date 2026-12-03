import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/shared/i18n/locale";
import { publishedSlugExists } from "@/shared/data/published-slug";
import { parseEntityPath } from "@/shared/i18n/entity-route";
import { decidedLocale, localeFromPathname } from "@/shared/i18n/negotiate";
import { LOCALE_COOKIE, routing } from "@/shared/i18n/routing";
import { updateStudioSession } from "@/modules/studio/server/proxy-session";
import { createPublicSupabase } from "@/shared/supabase/public";

const handleLocaleRouting = createMiddleware(routing);

/** Site default language from settings; `en` if it cannot be read. */
async function settingsDefaultLocale(): Promise<Locale> {
  try {
    const { data } = await createPublicSupabase()
      .from("settings")
      .select("default_locale")
      .maybeSingle();
    return isLocale(data?.default_locale)
      ? data.default_locale
      : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

const COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
  path: "/",
} as const;

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/studio" || pathname.startsWith("/studio/")) {
    return updateStudioSession(request);
  }
  if (request.nextUrl.pathname === "/") {
    const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
    const acceptLanguage = request.headers.get("accept-language");
    // Only hit the database when neither the cookie nor the browser decides:
    // then the site's default language from the studio settings applies.
    const locale =
      decidedLocale({ cookie, acceptLanguage }) ??
      (await settingsDefaultLocale());

    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, locale, COOKIE_OPTIONS);
    return response;
  }
  // Unknown or unpublished slugs: answer before the page starts streaming (a
  // streamed notFound() keeps its 200), by rewriting to the localized 404.
  const entity = parseEntityPath(pathname);
  if (entity && !(await publishedSlugExists(entity))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${entity.locale}/not-found`;
    return NextResponse.rewrite(url);
  }
  const response = handleLocaleRouting(request);
  // Remember the language the visitor last chose, however they got there.
  const visited = localeFromPathname(request.nextUrl.pathname);
  if (visited && request.cookies.get(LOCALE_COOKIE)?.value !== visited) {
    response.cookies.set(LOCALE_COOKIE, visited, COOKIE_OPTIONS);
  }
  return response;
}

export const config = {
  matcher: [
    // The studio only gets its artist session refreshed (updateStudioSession).
    "/studio/:path*",
    // Public routes: skip /api, /studio, /dev, Next internals and files with an extension.
    "/((?!(?:api|studio|dev|_next|_vercel)(?:/|$)|.*\\..*).*)",
  ],
};
