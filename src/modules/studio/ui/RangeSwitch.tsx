import Link from "next/link";
import { RANGES, type Range } from "@/modules/analytics/domain/range";
import { cx } from "@/shared/design-system/primitives/cx";
import styles from "./Analytics.module.css";

/**
 * The 7 days / 30 days / All time switch. Each choice is a link to the same
 * page with `?range=`, so the numbers are always rendered by the server and
 * the current choice is shared by `aria-current`.
 */
export function RangeSwitch({
  label,
  labels,
  current,
}: {
  label: string;
  labels: Record<Range, string>;
  current: Range;
}) {
  return (
    <nav aria-label={label} className={styles.segments}>
      {RANGES.map((range) => (
        <Link
          key={range}
          href={`/studio/analytics?range=${range}`}
          aria-current={range === current ? "true" : undefined}
          className={cx(styles.segment, range === current && styles.segmentOn)}
        >
          {labels[range]}
        </Link>
      ))}
    </nav>
  );
}
