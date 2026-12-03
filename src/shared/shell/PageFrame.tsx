import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { getSettings } from "@/shared/data/public-queries";
import { RoomProvider, type Room } from "@/shared/design-system";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/shared/i18n/locale";
import type { RoutePath } from "@/shared/i18n/routes";
import styles from "./PageFrame.module.css";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export interface PageFrameProps {
  /** Internal route of the page (drives the active nav item). */
  route: RoutePath;
  /** Public href of this same page in each locale, for the language switch. */
  languageHrefs: Record<Locale, string>;
  /** Room color for the page; omit for the base cream. */
  room?: Room;
  children: ReactNode;
}

/**
 * Header, main and footer around a page, inside its room. Pages render this
 * themselves because the language switch needs the page's own per-locale
 * hrefs (entity slugs differ per language), which a layout cannot know.
 */
export async function PageFrame({
  route,
  languageHrefs,
  room,
  children,
}: PageFrameProps) {
  const rawLocale = await getLocale();
  const locale: Locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const [t, settings] = await Promise.all([
    getTranslations("Nav"),
    getSettings(),
  ]);

  return (
    <RoomProvider room={room} className={styles.frame}>
      <a href="#main" className={styles.skip}>
        {t("skipToContent")}
      </a>
      <SiteHeader
        locale={locale}
        route={route}
        languageHrefs={languageHrefs}
        instagram={settings?.settings.instagram ?? null}
      />
      <main id="main" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <SiteFooter
        locale={locale}
        languageHrefs={languageHrefs}
        settings={settings}
      />
    </RoomProvider>
  );
}
