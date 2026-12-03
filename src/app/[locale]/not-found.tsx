import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/shared/design-system";
import { localizedHref } from "@/shared/i18n/routes";
import { requireLocale } from "@/shared/i18n/require-locale";
import { SITE_NAME } from "@/shared/seo/page-metadata";
import { PageFrame } from "@/shared/shell/PageFrame";
import styles from "@/shared/shell/PlaceholderPage.module.css";
import { staticHrefs } from "@/shared/shell/route-alternates";

export default async function NotFound() {
  const locale = requireLocale(await getLocale());
  const t = await getTranslations("NotFound");
  return (
    <PageFrame route="/" languageHrefs={staticHrefs("/")}>
      {/* A not-found boundary cannot export metadata, so React hoists this
          tab title, suffixed with the short name like every inner page. */}
      <title>{`${t("title").replace(/\.$/, "")} — ${SITE_NAME}`}</title>
      <h1 className={styles.title}>{t("title")}</h1>
      <div className={styles.body}>
        <p>{t("body")}</p>
        <ButtonLink href={localizedHref(locale, "/")} variant="quiet">
          {t("home")}
        </ButtonLink>
      </div>
    </PageFrame>
  );
}
