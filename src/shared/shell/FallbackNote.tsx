import { getTranslations } from "next-intl/server";
import styles from "./FallbackNote.module.css";

/** Shown when a page borrows text from the other language (see resolveFields). */
export async function FallbackNote() {
  const t = await getTranslations("Fallback");
  return (
    <p className={styles.note} role="note">
      {t("note")}
    </p>
  );
}
