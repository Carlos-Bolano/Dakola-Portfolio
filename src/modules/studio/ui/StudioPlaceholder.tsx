import styles from "./StudioPlaceholder.module.css";

/** Stand-in for a studio page that a later phase builds. */
export function StudioPlaceholder({
  title,
  note,
}: {
  title: string;
  note: string;
}) {
  return (
    <div>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.note}>{note}</p>
    </div>
  );
}
