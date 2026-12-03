import { getTranslations } from "next-intl/server";
import type { SettingsRecord } from "@/modules/settings/domain/settings";
import { resolveContactEmail } from "@/modules/settings/domain/contact-email";
import { Marginalia } from "@/shared/design-system";
import type { Locale } from "@/shared/i18n/locale";
import { instagramHandle, instagramUrl } from "@/shared/shell/nav";
import { ContactForm, type ContactFormCopy } from "./ContactForm";
import styles from "./ContactView.module.css";

export interface ContactViewProps {
  locale: Locale;
  settings: SettingsRecord | null;
}

export async function ContactView({ locale, settings }: ContactViewProps) {
  const t = await getTranslations("Contact");
  const email = resolveContactEmail(locale, settings);
  const instagram = settings?.settings.instagram;
  const igHref = instagramUrl(instagram);

  const copy: ContactFormCopy = {
    label: t("form.label"),
    name: t("form.name"),
    email: t("form.email"),
    projectType: t("form.projectType"),
    message: t("form.message"),
    send: t("form.send"),
    sending: t("form.sending"),
    sent: t("form.sent"),
    honeypot: t("form.honeypot"),
    projectTypes: {
      editorial: t("projectTypes.editorial"),
      character: t("projectTypes.character"),
      commission: t("projectTypes.commission"),
      collaboration: t("projectTypes.collaboration"),
      unsure: t("projectTypes.unsure"),
    },
  };

  return (
    <div className={styles.page}>
      <div>
        <p className={styles.eyebrow}>{t("eyebrow")}</p>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
        <dl className={styles.channels}>
          {email ? (
            <div>
              <dt className={styles.term}>{t("emailTerm")}</dt>
              <dd className={styles.value}>
                <a href={`mailto:${email}`}>{email}</a>
              </dd>
            </div>
          ) : null}
          {igHref ? (
            <div>
              <dt className={styles.term}>{t("instagramTerm")}</dt>
              <dd className={styles.value}>
                <a href={igHref}>{instagramHandle(instagram)}</a>
              </dd>
            </div>
          ) : null}
        </dl>
        <Marginalia rotate={-3} className={styles.marginalia}>
          {t("marginalia")}
        </Marginalia>
      </div>
      <ContactForm locale={locale} copy={copy} />
    </div>
  );
}
