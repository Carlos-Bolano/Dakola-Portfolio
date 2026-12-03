import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { ArtworkImage } from "@/modules/media/ui/ArtworkImage";
import { Marginalia } from "@/shared/design-system";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { sketchLayout } from "../domain/layout";
import { sketchRotation } from "../domain/rotation";
import type { SketchRecord } from "../domain/sketch";
import styles from "./SketchbookView.module.css";

export interface SketchbookViewProps {
  locale: Locale;
  /** Published sketches, already ordered by sort. */
  sketches: readonly SketchRecord[];
}

export async function SketchbookView({
  locale,
  sketches,
}: SketchbookViewProps) {
  const t = await getTranslations("Sketchbook");

  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>{t("eyebrow")}</p>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.intro}>{t("intro")}</p>

      {sketches.length > 0 ? (
        <ul role="list" aria-label={t("listLabel")} className={styles.grid}>
          {sketches.map((record, index) => {
            const { values, borrowed } = resolveFields(
              locale,
              record.translations,
              ["caption", "alt"],
            );
            const { width, offset } = sketchLayout(index);
            const hasImage = Object.keys(record.variants).length > 0;
            return (
              <li
                key={record.sketch.id}
                className={styles.item}
                data-reveal=""
                style={
                  {
                    "--i": index % 3,
                    "--w": `${width}px`,
                    "--mt": `${offset}px`,
                  } as CSSProperties
                }
              >
                <figure
                  className={styles.card}
                  style={
                    {
                      "--rot": `${sketchRotation(record.sketch.id)}deg`,
                    } as CSSProperties
                  }
                >
                  {record.sketch.tape ? (
                    <span aria-hidden="true" className={styles.tape} />
                  ) : null}
                  <div>
                    <ArtworkImage
                      image={
                        hasImage
                          ? {
                              variants: record.variants,
                              width: null,
                              height: null,
                            }
                          : null
                      }
                      alt={values.alt || values.caption}
                      altLang={values.alt ? borrowed.alt : borrowed.caption}
                      ratio={record.sketch.ratio}
                      room={record.sketch.room}
                      sizes="(max-width: 760px) 50vw, 300px"
                    />
                  </div>
                  <figcaption
                    lang={borrowed.caption}
                    className={styles.caption}
                  >
                    {values.caption}
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>{t("empty")}</p>
      )}

      <Marginalia rotate={2} className={styles.marginalia}>
        {t("marginalia")}
      </Marginalia>
    </div>
  );
}
