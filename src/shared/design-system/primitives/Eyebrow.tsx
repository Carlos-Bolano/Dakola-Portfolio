import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Eyebrow.module.css";

export interface EyebrowProps {
  as?: "p" | "span" | "div" | "h2" | "h3";
  children: ReactNode;
  className?: string;
}

/** Monospace meta label: uppercase, wide tracking. */
export function Eyebrow({ as: Tag = "p", children, className }: EyebrowProps) {
  return <Tag className={cx(styles.eyebrow, className)}>{children}</Tag>;
}
