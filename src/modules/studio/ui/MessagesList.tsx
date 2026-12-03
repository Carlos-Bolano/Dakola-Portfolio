"use client";

import { useState } from "react";
import { cx } from "@/shared/design-system/primitives/cx";
import type { InboxItem } from "../domain/inbox";
import { fill, type StudioMessages } from "../messages";
import { deleteMessageAction, setMessageReadAction } from "./inbox-actions";
import styles from "./MessagesList.module.css";

type T = StudioMessages["messages"];

interface Notice {
  readonly kind: "ok" | "error";
  readonly text: string;
}

/** The inbox: read or unread state, mailto links, inline delete confirmation. */
export function MessagesList({ initial, t }: { initial: InboxItem[]; t: T }) {
  const [items, setItems] = useState(initial);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const unread = items.filter((item) => item.unread).length;

  async function toggle(item: InboxItem) {
    const nextUnread = !item.unread;
    setItems((list) =>
      list.map((m) => (m.id === item.id ? { ...m, unread: nextUnread } : m)),
    );
    try {
      const result = await setMessageReadAction(item.id, !nextUnread);
      if (!result.ok) throw new Error("not updated");
    } catch {
      setItems((list) =>
        list.map((m) => (m.id === item.id ? { ...m, unread: item.unread } : m)),
      );
      setNotice({ kind: "error", text: t.failed });
    }
  }

  async function remove(item: InboxItem) {
    setConfirmId(null);
    try {
      const result = await deleteMessageAction(item.id);
      if (!result.ok) throw new Error("not deleted");
      setItems((list) => list.filter((m) => m.id !== item.id));
      setNotice({ kind: "ok", text: t.deleted });
    } catch {
      setNotice({ kind: "error", text: t.failed });
    }
  }

  return (
    <div>
      <div className={styles.head}>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.summary} data-testid="messages-summary">
          {unread > 0 ? fill(t.summary, { n: String(unread) }) : t.allRead}
        </p>
      </div>

      <div role="status">
        {notice ? (
          <p
            className={cx(
              styles.notice,
              notice.kind === "error" && styles.noticeError,
            )}
          >
            {notice.kind === "ok" ? "✓ " : null}
            {notice.text}
          </p>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <ol className={styles.list} aria-label={t.listLabel}>
          {items.map((item) => (
            <li
              key={item.id}
              className={cx(styles.item, item.unread && styles.itemUnread)}
              data-testid="message-row"
              data-unread={item.unread}
            >
              <div className={styles.meta}>
                <span className={styles.who}>
                  <span className={styles.name}>{item.name}</span>
                  <a className={styles.email} href={`mailto:${item.email}`}>
                    {item.email}
                  </a>
                </span>
                <span className={styles.facts}>
                  <span
                    className={item.unread ? styles.unreadTag : styles.readTag}
                  >
                    {item.unread ? t.unread : t.read}
                  </span>
                  <span>
                    {t.topic}: {item.topic ?? t.noTopic}
                  </span>
                  <time dateTime={item.sentAt}>{item.dateLabel}</time>
                </span>
              </div>
              <p className={styles.body}>{item.message}</p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.action}
                  aria-label={fill(
                    item.unread ? t.markReadLabel : t.markUnreadLabel,
                    { name: item.name },
                  )}
                  onClick={() => void toggle(item)}
                >
                  {item.unread ? t.markRead : t.markUnread}
                </button>
                <button
                  type="button"
                  className={cx(styles.action, styles.danger)}
                  aria-label={fill(t.deleteLabel, { name: item.name })}
                  aria-expanded={confirmId === item.id}
                  onClick={() => setConfirmId(item.id)}
                >
                  {t.delete}
                </button>
              </div>
              {confirmId === item.id ? (
                <div
                  role="group"
                  aria-label={fill(t.confirmQuestion, { name: item.name })}
                  className={styles.confirm}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setConfirmId(null);
                  }}
                >
                  <p>{fill(t.confirmQuestion, { name: item.name })}</p>
                  <div className={styles.confirmButtons}>
                    <button
                      type="button"
                      autoFocus
                      className={styles.confirmNo}
                      onClick={() => setConfirmId(null)}
                    >
                      {t.confirmNo}
                    </button>
                    <button
                      type="button"
                      className={styles.confirmYes}
                      onClick={() => void remove(item)}
                    >
                      {t.confirmYes}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
