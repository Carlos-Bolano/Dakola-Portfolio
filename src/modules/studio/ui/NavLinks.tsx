"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./StudioShell.module.css";

export interface NavItem {
  readonly href: string;
  readonly label: string;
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
          </Link>
        );
      })}
    </nav>
  );
}
