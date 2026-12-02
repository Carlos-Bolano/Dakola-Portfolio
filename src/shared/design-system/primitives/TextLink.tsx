import Link from "next/link";
import type { ComponentProps } from "react";
import { Hat, type HatName } from "../hats/Hat";
import { cx } from "./cx";
import { HandUnderline } from "./HandUnderline";
import styles from "./TextLink.module.css";

export interface TextLinkProps extends ComponentProps<typeof Link> {
  /** Keeps the underline drawn (current page). */
  active?: boolean;
  /** Tiny hat perched above the label when active, as in the nav. */
  hat?: HatName;
}

/** Mono caption link; the hand-drawn underline draws left to right in 250ms. */
export function TextLink({
  active = false,
  hat,
  className,
  children,
  ...rest
}: TextLinkProps) {
  return (
    <Link
      className={cx(styles.link, className)}
      data-active={active ? "true" : undefined}
      aria-current={active ? "page" : undefined}
      {...rest}
    >
      {active && hat ? (
        <Hat name={hat} size={16} className={styles.hat} />
      ) : null}
      {children}
      <HandUnderline className={styles.underline} />
    </Link>
  );
}
