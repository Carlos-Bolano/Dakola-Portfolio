import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/shared/i18n/locale";
import { localeFromPathname, negotiateLocale } from "@/shared/i18n/negotiate";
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
    // Only hit the database when neither the cookie nor the browser decides.
    const decided = negotiateLocale({
      cookie,
      acceptLanguage,
      fallback: DEFAULT_LOCALE,
    });
    const undecided =
      !isLocale(cookie) &&
      negotiateLocale({ cookie, acceptLanguage, fallback: "es" }) !== decided;
    const locale = undecided ? await settingsDefaultLocale() : decided;

    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, locale, COOKIE_OPTIONS);
    return response;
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
