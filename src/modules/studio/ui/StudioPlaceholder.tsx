import Link from "next/link";
import styles from "./StudioPlaceholder.module.css";

/** Stand-in for a studio page that a later phase builds. */
export function StudioPlaceholder({
  title,
  note,
  back,
}: {
  title: string;
  note: string;
  /** Optional link back to the illustrations list. */
  back?: string;
}) {
  return (
    <div>
      {back ? (
        <Link href="/studio/artworks" className={styles.back}>
          {back}
        </Link>
      ) : null}
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.note}>{note}</p>
    </div>
  );
}
