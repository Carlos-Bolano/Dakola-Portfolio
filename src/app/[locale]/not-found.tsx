import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/shared/design-system";
import { localizedHref } from "@/shared/i18n/routes";
import { requireLocale } from "@/shared/i18n/require-locale";
import { PageFrame } from "@/shared/shell/PageFrame";
import styles from "@/shared/shell/PlaceholderPage.module.css";
import { staticHrefs } from "@/shared/shell/route-alternates";

export default async function NotFound() {
  const locale = requireLocale(await getLocale());
  const t = await getTranslations("NotFound");
  return (
    <PageFrame route="/" languageHrefs={staticHrefs("/")}>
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
