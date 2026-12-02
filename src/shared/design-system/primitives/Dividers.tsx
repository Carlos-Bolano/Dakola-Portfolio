import type { CSSProperties } from "react";
import { cx } from "./cx";
import styles from "./Dividers.module.css";

export interface DividerProps {
  /** Any CSS color; defaults to the surrounding text color. */
  color?: string;
  className?: string;
}

export interface TornDividerProps extends DividerProps {
  /** Mirror vertically so the torn edge faces down. */
  flip?: boolean;
}

/** Hand-cut edge (clip-path), never a straight rule. Place above a block of the same color. */
export function TornDivider({
  color,
  flip = false,
  className,
}: TornDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={cx(styles.torn, flip && styles.flip, className)}
      style={
        color ? ({ "--divider-color": color } as CSSProperties) : undefined
      }
    />
  );
}

/** Soft, uneven ink wash used as a quiet section break. */
export function InkWash({ color, className }: DividerProps) {
  return (
    <div
      aria-hidden="true"
      className={cx(styles.wash, className)}
      style={
        color ? ({ "--divider-color": color } as CSSProperties) : undefined
      }
    />
  );
}
