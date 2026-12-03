import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { Locale } from "@/shared/i18n/locale";
import {
  resolveStudioLocale,
  STUDIO_LOCALE_COOKIE,
} from "../domain/studio-locale";

/** The studio UI language for this request (cookie, then browser, then English). */
export const getStudioLocale = cache(async (): Promise<Locale> => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return resolveStudioLocale({
    cookie: cookieStore.get(STUDIO_LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
});
