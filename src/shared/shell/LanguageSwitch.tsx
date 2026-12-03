import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { HandUnderline } from "@/shared/design-system";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { cx } from "@/shared/design-system/primitives/cx";
import styles from "./LanguageSwitch.module.css";

export interface LanguageSwitchProps {
  current: Locale;
  /** Public href of the same page in each locale. */
  hrefs: Record<Locale, string>;
  className?: string;
}

/** Two links, one per language; the current one is marked with aria-current. */
export async function LanguageSwitch({
  current,
  hrefs,
  className,
}: LanguageSwitchProps) {
  const t = await getTranslations("Language");
  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cx(styles.group, className)}
    >
      {LOCALES.map((locale, index) => {
        const active = locale === current;
        return (
          <span key={locale} className={styles.item}>
            {index > 0 ? (
              <span aria-hidden="true" className={styles.slash}>
                /
              </span>
            ) : null}
            <Link
              href={hrefs[locale]}
              hrefLang={locale}
              lang={locale}
              prefetch={false}
              aria-current={active ? "true" : undefined}
              data-active={active ? "true" : undefined}
              className={styles.link}
            >
              {t(locale)}
              <HandUnderline className={styles.underline} />
            </Link>
          </span>
        );
      })}
    </div>
  );
}
