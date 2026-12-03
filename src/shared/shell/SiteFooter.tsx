import { getTranslations } from "next-intl/server";
import { resolveContactEmail } from "@/modules/settings/domain/contact-email";
import type { SettingsRecord } from "@/modules/settings/domain/settings";
import { SignatureMark } from "@/shared/design-system";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { LanguageSwitch } from "./LanguageSwitch";
import { instagramUrl } from "./nav";
import styles from "./SiteFooter.module.css";

export interface SiteFooterProps {
  locale: Locale;
  languageHrefs: Record<Locale, string>;
  settings: SettingsRecord | null;
}

export async function SiteFooter({
  locale,
  languageHrefs,
  settings,
}: SiteFooterProps) {
  const t = await getTranslations("Footer");
  const tagline =
    resolveFields(locale, settings?.translations ?? {}, ["tagline"]).values
      .tagline || t("tagline");
  const instagram = instagramUrl(settings?.settings.instagram);
  const email = resolveContactEmail(locale, settings);

  return (
    <footer className={styles.footer}>
      <div>
        <p className={styles.wordmark}>Dakola</p>
        <p className={styles.tagline}>{tagline}</p>
      </div>
      <div className={styles.links}>
        {instagram ? (
          <a
            href={instagram}
            className={styles.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("instagram")}
          </a>
        ) : null}
        {email ? (
          <a href={`mailto:${email}`} className={styles.link}>
            {t("email")}
          </a>
        ) : null}
        <LanguageSwitch
          current={locale}
          hrefs={languageHrefs}
          className={styles.language}
        />
      </div>
      <div className={styles.signature}>
        <SignatureMark />
        <p className={styles.copyright}>{t("copyright")}</p>
      </div>
    </footer>
  );
}
