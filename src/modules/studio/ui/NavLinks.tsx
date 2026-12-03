"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./StudioShell.module.css";

export interface NavItem {
  readonly href: string;
  readonly label: string;
  /** A count shown after the label (unread messages); `text` is the spoken form. */
  readonly badge?: { readonly count: number; readonly text: string };
}

/** Studio section links; the current section is marked with aria-current. */
export function NavLinks({
  items,
  label,
}: {
  items: readonly NavItem[];
  label: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={styles.nav}>
      {items.map((item) => {
        const current =
          item.href === "/studio"
            ? pathname === "/studio"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={styles.navLink}
          >
            {item.label}
            {item.badge && item.badge.count > 0 ? (
              <>
                <span aria-hidden="true" className={styles.badge}>
                  {item.badge.count}
                </span>
                <span className={styles.srOnly}>, {item.badge.text}</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
