import type { TrendPoint } from "@/modules/analytics/domain/trend";
import { trendGeometry } from "@/modules/analytics/domain/trend";
import styles from "./Analytics.module.css";

export interface TrendChartLabels {
  /** Accessible summary of the chart, also its image name. */
  readonly summary: string;
  readonly period: string;
  readonly views: string;
}

export interface TrendRow {
  readonly period: string;
  readonly views: string;
}

/**
 * Views over time as plain SVG in the studio palette (dusty-sky area, petrol
 * line). The picture is described by `summary`, and the same numbers are
 * available as a table for screen readers.
 */
export function TrendChart({
  points,
  rows,
  labels,
}: {
  points: readonly TrendPoint[];
  rows: readonly TrendRow[];
  labels: TrendChartLabels;
}) {
  const { line, area } = trendGeometry(points);
  return (
    <div className={styles.trendWrap} data-testid="trend-chart">
      <svg
        viewBox="0 0 600 160"
        preserveAspectRatio="none"
        role="img"
        aria-label={labels.summary}
        className={styles.trend}
      >
        <polygon points={area} className={styles.trendArea} />
        <polyline
          points={line}
          className={styles.trendLine}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className={styles.srOnly}>
        <table>
          <caption>{labels.summary}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.period}</th>
              <th scope="col">{labels.views}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.period}>
                <th scope="row">{row.period}</th>
                <td>{row.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
