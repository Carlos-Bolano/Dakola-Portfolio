import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { cx } from "@/shared/design-system/primitives/cx";
import { setStudioLocale } from "./actions";
import styles from "./LanguageToggle.module.css";

/** EN / ES switch for the studio UI; the choice is saved in a cookie. */
export function LanguageToggle({
  current,
  label,
  tone = "light",
}: {
  current: Locale;
  label: string;
  tone?: "light" | "dark";
}) {
  return (
    <form
      action={setStudioLocale}
      role="group"
      aria-label={label}
      className={cx(styles.group, tone === "dark" && styles.dark)}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          lang={locale}
          aria-pressed={locale === current}
          className={styles.button}
        >
          {locale.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
