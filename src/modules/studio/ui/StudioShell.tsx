import type { ReactNode } from "react";
import type { Locale } from "@/shared/i18n/locale";
import type { StudioMessages } from "../messages";
import { signOut } from "./actions";
import { LanguageToggle } from "./LanguageToggle";
import { NavLinks, type NavItem } from "./NavLinks";
import styles from "./StudioShell.module.css";

const SECTIONS = [
  ["/studio", "dashboard"],
  ["/studio/artworks", "artworks"],
  ["/studio/collections", "collections"],
  ["/studio/analytics", "analytics"],
  ["/studio/settings", "settings"],
] as const;

/** Night-blue sidebar (a top bar on phones) around the studio pages. */
export function StudioShell({
  locale,
  t,
  children,
}: {
  locale: Locale;
  t: StudioMessages;
  children: ReactNode;
}) {
  const items: NavItem[] = SECTIONS.map(([href, key]) => ({
    href,
    label: t.nav[key],
  }));
  return (
    <div className={styles.frame}>
      <a href="#studio-main" className={styles.skip}>
        {t.shell.skip}
      </a>
      <aside className={styles.side}>
        <div className={styles.brand}>
          <p className={styles.brandName}>{t.login.brand}</p>
          <p className={styles.brandSub}>{t.shell.studio}</p>
        </div>
        <NavLinks items={items} label={t.shell.primaryNav} />
        <div className={styles.tools}>
          <LanguageToggle
            current={locale}
            label={t.shell.language}
            tone="dark"
          />
          <a href={`/${locale}`} className={styles.toolLink}>
            {t.shell.viewSite}
          </a>
          <form action={signOut}>
            <button type="submit" className={styles.toolButton}>
              {t.shell.signOut}
            </button>
          </form>
        </div>
      </aside>
      <main id="studio-main" tabIndex={-1} className={styles.main}>
        {children}
      </main>
    </div>
  );
}
