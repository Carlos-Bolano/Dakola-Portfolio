import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { TextLink } from "@/shared/design-system";
import type { Locale } from "@/shared/i18n/locale";
import { localizedHref, type RoutePath } from "@/shared/i18n/routes";
import { LanguageSwitch } from "./LanguageSwitch";
import { MobileMenu, type MobileMenuItem } from "./MobileMenu";
import { instagramUrl, isNavActive, NAV_ITEMS } from "./nav";
import styles from "./SiteHeader.module.css";

export interface SiteHeaderProps {
  locale: Locale;
  /** Internal route of the current page; decides the active nav item. */
  route: RoutePath;
  languageHrefs: Record<Locale, string>;
  instagram: string | null;
}

export async function SiteHeader({
  locale,
  route,
  languageHrefs,
  instagram,
}: SiteHeaderProps) {
  const [t, menu, brand] = await Promise.all([
    getTranslations("Nav"),
    getTranslations("Menu"),
    getTranslations("Brand"),
  ]);
  const homeHref = localizedHref(locale, "/");
  const instagramHref = instagramUrl(instagram);

  const items: MobileMenuItem[] = NAV_ITEMS.map((item) => ({
    key: item.key,
    label: t(item.key),
    href: localizedHref(locale, item.route),
    active: isNavActive(item.key, route),
  }));
  if (instagramHref) {
    items.push({
      key: "instagram",
      label: t("instagram"),
      href: instagramHref,
      active: false,
      external: true,
    });
  }

  return (
    <header className={styles.header}>
      <Link
        href={homeHref}
        aria-label={brand("homeLabel")}
        className={styles.wordmark}
      >
        Dakola
      </Link>
      <nav aria-label={t("label")} className={styles.nav}>
        {items.map((item) => (
          <TextLink
            key={item.key}
            href={item.href}
            active={item.active}
            hat="party"
            {...(item.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {item.label}
          </TextLink>
        ))}
        <LanguageSwitch
          current={locale}
          hrefs={languageHrefs}
          className={styles.language}
        />
      </nav>
      <MobileMenu
        items={items}
        homeHref={homeHref}
        labels={{
          open: menu("open"),
          close: menu("close"),
          title: menu("title"),
          ferns: menu("ferns"),
        }}
        languageSwitch={
          <LanguageSwitch current={locale} hrefs={languageHrefs} />
        }
      />
    </header>
  );
}
