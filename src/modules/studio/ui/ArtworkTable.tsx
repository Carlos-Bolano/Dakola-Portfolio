"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react";
import { cx } from "@/shared/design-system/primitives/cx";
import { deleteArtwork } from "./actions";
import styles from "./ArtworksView.module.css";

export interface ArtworkRowView {
  readonly id: string;
  readonly title: string;
  readonly plate: string;
  readonly collection: string;
  readonly year: string;
  readonly published: boolean;
  readonly statusLabel: string;
  readonly completeness: string;
  readonly block: string;
  readonly thumbnailUrl: string | null;
  readonly viewHref: string | null;
  readonly views: string;
  readonly downloads: string;
  readonly editLabel: string;
  readonly viewLabel: string;
  readonly deleteLabel: string;
  readonly confirmQuestion: string;
  readonly confirmGroup: string;
  readonly deletedNotice: string;
}

export interface ArtworkTableLabels {
  readonly listLabel: string;
  readonly empty: string;
  readonly columns: {
    readonly title: string;
    readonly collection: string;
    readonly year: string;
    readonly status: string;
    readonly views: string;
    readonly downloads: string;
  };
  readonly viewsUnit: string;
  readonly downloadsUnit: string;
  readonly edit: string;
  readonly view: string;
  readonly delete: string;
  readonly confirmYes: string;
  readonly confirmNo: string;
  readonly deleting: string;
  readonly deleteFailed: string;
}

interface Notice {
  readonly kind: "ok" | "error";
  readonly text: string;
}

/** The illustrations list with an inline delete confirmation per row. */
export function ArtworkTable({
  rows,
  labels,
}: {
  rows: readonly ArtworkRowView[];
  labels: ArtworkTableLabels;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const noticeRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (notice?.kind !== "ok") return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function confirmDelete(row: ArtworkRowView) {
    startTransition(async () => {
      const result = await deleteArtwork(row.id);
      setConfirmId(null);
      if (result.ok) {
        setRemoved((current) => new Set(current).add(row.id));
        setNotice({ kind: "ok", text: row.deletedNotice });
      } else {
        setNotice({ kind: "error", text: labels.deleteFailed });
      }
      // The row is gone: keep keyboard focus somewhere meaningful.
      queueMicrotask(() => noticeRef.current?.focus());
    });
  }

  const visible = rows.filter((row) => !removed.has(row.id));

  return (
    <div>
      <div role="status">
        {notice ? (
          <p
            ref={noticeRef}
            tabIndex={-1}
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
      {visible.length === 0 ? (
        <p className={styles.empty}>{labels.empty}</p>
      ) : (
        <ul className={styles.list} aria-label={labels.listLabel}>
          <li aria-hidden="true" className={styles.header}>
            <span style={{ flex: "0 0 44px" }} />
            <span style={{ flex: "1 1 180px" }}>{labels.columns.title}</span>
            <span style={{ flex: "0 0 160px" }}>
              {labels.columns.collection}
            </span>
            <span style={{ flex: "0 0 48px" }}>{labels.columns.year}</span>
            <span style={{ flex: "0 0 150px" }}>{labels.columns.status}</span>
            <span style={{ flex: "0 0 64px", textAlign: "right" }}>
              {labels.columns.views}
            </span>
            <span style={{ flex: "0 0 84px", textAlign: "right" }}>
              {labels.columns.downloads}
            </span>
            <span style={{ flex: "0 0 190px" }} />
          </li>
          {visible.map((row) => (
            <li key={row.id} className={styles.row} data-testid="artwork-row">
              <span
                aria-hidden="true"
                className={styles.thumb}
                style={{ "--block": row.block } as CSSProperties}
              >
                {row.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.thumbnailUrl} alt="" loading="lazy" />
                ) : null}
              </span>
              <span className={styles.name}>
                <span className={styles.nameTitle}>{row.title}</span>
                <span className={styles.plate}>{row.plate}</span>
              </span>
              <span className={styles.collection}>{row.collection}</span>
              <span className={styles.year}>{row.year}</span>
              <span className={styles.statusCell}>
                <span
                  className={cx(
                    styles.badge,
                    row.published ? styles.published : styles.draft,
                  )}
                >
                  {row.statusLabel}
                </span>
                <span className={styles.completeness}>{row.completeness}</span>
              </span>
              <span className={cx(styles.num, styles.views)}>
                <span data-testid="artwork-views">{row.views}</span>
                <span className={styles.unit}>{labels.viewsUnit}</span>
              </span>
              <span className={cx(styles.num, styles.downloads)}>
                <span data-testid="artwork-downloads">{row.downloads}</span>
                <span className={styles.unit}>{labels.downloadsUnit}</span>
              </span>
              <span className={styles.actions}>
                <Link
                  href={`/studio/artworks/${row.id}`}
                  className={styles.action}
                  aria-label={row.editLabel}
                >
                  {labels.edit}
                </Link>
                {row.viewHref ? (
                  <a
                    href={row.viewHref}
                    className={styles.action}
                    aria-label={row.viewLabel}
                  >
                    {labels.view}
                  </a>
                ) : null}
                <button
                  type="button"
                  className={cx(styles.action, styles.danger)}
                  aria-label={row.deleteLabel}
                  aria-expanded={confirmId === row.id}
                  onClick={() => setConfirmId(row.id)}
                >
                  {labels.delete}
                </button>
              </span>
              {confirmId === row.id ? (
                <div
                  role="group"
                  aria-label={row.confirmGroup}
                  className={styles.confirm}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && !pending) setConfirmId(null);
                  }}
                >
                  <p className={styles.confirmText}>{row.confirmQuestion}</p>
                  <div className={styles.confirmButtons}>
                    <button
                      type="button"
                      autoFocus
                      className={styles.confirmNo}
                      disabled={pending}
                      onClick={() => setConfirmId(null)}
                    >
                      {labels.confirmNo}
                    </button>
                    <button
                      type="button"
                      className={styles.confirmYes}
                      disabled={pending}
                      onClick={() => confirmDelete(row)}
                    >
                      {pending ? labels.deleting : labels.confirmYes}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
