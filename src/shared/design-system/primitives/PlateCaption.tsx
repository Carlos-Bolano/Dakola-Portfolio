import { cx } from "./cx";
import styles from "./PlateCaption.module.css";

export interface PlateCaptionProps {
  /** Plate number, e.g. "Nº 014". */
  number: string;
  year?: number;
  /** Common name of the artwork. */
  title: string;
  /** Habitat line (the collection). */
  habitat: string;
  className?: string;
}

/** Specimen-plate caption: number, title, habitat. */
export function PlateCaption({
  number,
  year,
  title,
  habitat,
  className,
}: PlateCaptionProps) {
  return (
    <div className={cx(styles.caption, className)}>
      <span className={styles.meta}>
        {number}
        {year ? ` · ${year}` : null}
      </span>
      <span className={styles.title}>{title}</span>
      <span className={styles.meta}>{habitat}</span>
    </div>
  );
}
