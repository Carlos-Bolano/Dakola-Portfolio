import type { CSSProperties } from "react";
import styles from "./Analytics.module.css";

export interface BarItem {
  readonly id: string;
  readonly title: string;
  /** The number as shown ("1,284"). */
  readonly count: string;
  /** Bar width, 0 to 100. */
  readonly share: number;
}

/**
 * A ranked list with a bar behind each number. The title and count are text,
 * so the bar is decoration only.
 */
export function BarList({
  id,
  title,
  color,
  empty,
  items,
}: {
  id: string;
  title: string;
  /** CSS color of the bars (a palette token). */
  color: string;
  empty: string;
  items: readonly BarItem[];
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={styles.heading}>
        {title}
      </h2>
      {items.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ol className={styles.bars} data-testid={`bars-${id}`}>
          {items.map((item) => (
            <li key={item.id}>
              <div className={styles.barRow}>
                <span>{item.title}</span>
                <span className={styles.barCount}>{item.count}</span>
              </div>
              <div aria-hidden="true" className={styles.barTrack}>
                <div
                  className={styles.barFill}
                  style={
                    { width: `${item.share}%`, "--bar": color } as CSSProperties
                  }
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
