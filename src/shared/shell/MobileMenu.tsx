"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Hat } from "@/shared/design-system";
import styles from "./MobileMenu.module.css";

export interface MobileMenuItem {
  key: string;
  label: string;
  href: string;
  active: boolean;
  external?: boolean;
}

export interface MobileMenuProps {
  items: readonly MobileMenuItem[];
  labels: { open: string; close: string; title: string; ferns: string };
  homeHref: string;
  /** Server-rendered language switch, shown at the bottom of the menu. */
  languageSwitch: React.ReactNode;
}

/**
 * Mobile navigation as a modal `<dialog>`: the browser traps focus, Escape
 * closes it and focus returns to the Menu button.
 */
export function MobileMenu({
  items,
  labels,
  homeHref,
  languageSwitch,
}: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className={styles.open}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        onClick={() => {
          dialog.current?.showModal();
          setExpanded(true);
        }}
      >
        <Hat name="cap" size={18} />
        {labels.open}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={labels.title}
        // Fires for every way out: Close, a link, Escape.
        onClose={() => setExpanded(false)}
      >
        <div className={styles.top}>
          <Link href={homeHref} className={styles.wordmark} onClick={close}>
            Dakola
          </Link>
          <button type="button" className={styles.close} onClick={close}>
            {labels.close}
          </button>
        </div>
        <nav aria-label={labels.title} className={styles.nav}>
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={styles.link}
              aria-current={item.active ? "page" : undefined}
              onClick={close}
              {...(item.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {item.label}
              {item.active ? (
                <Hat name="party" size={22} className={styles.hat} />
              ) : null}
            </Link>
          ))}
        </nav>
        <div className={styles.language}>{languageSwitch}</div>
        <p className={styles.ferns} aria-hidden="true">
          {labels.ferns}
        </p>
      </dialog>
    </>
  );
}
