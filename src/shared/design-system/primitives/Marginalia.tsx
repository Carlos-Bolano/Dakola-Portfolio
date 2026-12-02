import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Marginalia.module.css";

export interface MarginaliaProps {
  children: ReactNode;
  /** Tilt in degrees; the design uses ±3-6. */
  rotate?: number;
  className?: string;
}

/** Handwritten annotation (Caveat). Use at most two per screen. */
export function Marginalia({
  children,
  rotate = -3,
  className,
}: MarginaliaProps) {
  return (
    <span
      className={cx(styles.note, className)}
      style={{ "--tilt": `${rotate}deg` } as CSSProperties}
    >
      {children}
    </span>
  );
}
