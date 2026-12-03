import styles from "./StatCards.module.css";

export interface StatCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
}

/** The design's row of big numbers on hairline-divided cards. */
export function StatCards({
  items,
  compact = false,
}: {
  items: readonly StatCard[];
  /** Analytics uses a slightly smaller number (it may be an artwork title). */
  compact?: boolean;
}) {
  return (
    <dl className={compact ? `${styles.grid} ${styles.compact}` : styles.grid}>
      {items.map((item) => (
        <div key={item.key} className={styles.card}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value} data-testid={`stat-${item.key}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
