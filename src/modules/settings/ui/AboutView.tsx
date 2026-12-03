import { getTranslations } from "next-intl/server";
import { ArtworkPlaceholder, Hat, type HatName } from "@/shared/design-system";
import type { Locale } from "@/shared/i18n/locale";
import { localizedHref } from "@/shared/i18n/routes";
import { FieldText } from "@/shared/shell/FieldText";
import Link from "next/link";
import { resolveAbout } from "../domain/about";
import type { SettingsRecord } from "../domain/settings";
import styles from "./AboutView.module.css";

export interface AboutViewProps {
  locale: Locale;
  settings: SettingsRecord | null;
}

/** Design values (is.about): hats that lead the obsessions list, in order. */
const BULLET_HATS = [
  "witch",
  "cap",
  "bucket",
  "scarf",
] as const satisfies readonly HatName[];

export async function AboutView({ locale, settings }: AboutViewProps) {
  const t = await getTranslations("About");
  const { text, obsessions } = resolveAbout(
    locale,
    settings?.translations ?? {},
  );

  return (
    <div className={styles.page}>
      <section className={styles.meet}>
        <div>
          <p className={styles.eyebrow}>{t("eyebrow")}</p>
          <FieldText
            resolved={text}
            field="aboutHeadline"
            as="h1"
            className={styles.title}
          />
        </div>
        <div className={styles.portrait}>
          <ArtworkPlaceholder
            room="petrol"
            ratio="3/4"
            label={t("portraitLabel")}
          />
        </div>
      </section>

      <div className={styles.columns}>
        <section>
          <h2 className={styles.heading}>{t("artistTitle")}</h2>
          <FieldText
            resolved={text}
            field="aboutArtist"
            className={styles.copy}
          />
        </section>

        <section>
          <h2 className={styles.heading}>{t("approachTitle")}</h2>
          <FieldText
            resolved={text}
            field="aboutApproach"
            className={styles.copy}
          />
        </section>

        <section>
          <h2 className={styles.heading}>{t("obsessionsTitle")}</h2>
          <ul role="list" lang={obsessions.lang} className={styles.obsessions}>
            {obsessions.items.map((item, index) => (
              <li key={item} className={styles.obsession}>
                <Hat
                  name={BULLET_HATS[index % BULLET_HATS.length] as HatName}
                  size={20}
                  className={styles.bullet}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className={styles.heading}>{t("availableTitle")}</h2>
          <FieldText
            resolved={text}
            field="availableFor"
            className={styles.availableCopy}
          />
          <Link
            href={localizedHref(locale, "/contact")}
            className={styles.write}
          >
            {t("writeToMe")}
          </Link>
        </section>
      </div>
    </div>
  );
}
