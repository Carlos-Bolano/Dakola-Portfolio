"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import { TextField } from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { buildSrcSet } from "@/modules/media/domain/srcset";
import type { Locale } from "@/shared/i18n/locale";
import { createBrowserSupabase } from "@/shared/supabase/browser";
import { getSupabaseEnv } from "@/shared/supabase/env";
import {
  mergeImageTexts,
  type EditorImage,
  type EditorImageKind,
} from "../domain/editor-model";
import { UPLOAD_ACCEPT, validateUpload } from "../domain/media-pipeline";
import { moveId, moveItem } from "../domain/reorder";
import { fill, type StudioMessages } from "../messages";
import {
  finalizeImageUploadAction,
  removeImageAction,
  reorderImagesAction,
  requestImageUploadAction,
} from "./editor-actions";
import styles from "./ArtworkEditor.module.css";

type PicturesMessages = StudioMessages["editor"]["pictures"];

interface Notice {
  readonly kind: "ok" | "error";
  readonly text: string;
}

interface Busy {
  readonly kind: EditorImageKind;
  readonly phase: "uploading" | "processing";
}

export interface PicturesSectionProps {
  /** Null until the artwork has been saved once. */
  artworkId: string | null;
  images: readonly EditorImage[];
  /** Replaces the list (after an upload, removal or reorder). */
  onImages: (next: EditorImage[]) => void;
  /** Edits the unsaved caption or alt text of one image. */
  onText: (
    id: string,
    locale: Locale,
    field: "caption" | "alt",
    value: string,
  ) => void;
  /** Language of the text fields being edited. */
  locale: Locale;
  t: PicturesMessages;
}

const TYPE_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
};

/** Some systems report no type for TIFF files: fall back to the extension. */
function contentTypeOf(file: File): string {
  if (file.type) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return TYPE_BY_EXTENSION[extension] ?? "";
}

function sourcesOf(image: EditorImage) {
  const { url } = getSupabaseEnv();
  return buildSrcSet(image.variants, (path) => buildPublicMediaUrl(url, path));
}

function Thumb({ image }: { image: EditorImage }) {
  const sources = sourcesOf(image);
  return (
    <span className={styles.thumb}>
      {sources ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={sources.src}
          srcSet={sources.srcSet}
          sizes="88px"
          alt=""
          loading="lazy"
        />
      ) : null}
    </span>
  );
}

/** The Pictures section: main artwork, process and detail images, downloads note. */
export function PicturesSection({
  artworkId,
  images,
  onImages,
  onText,
  locale,
  t,
}: PicturesSectionProps) {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [fileOver, setFileOver] = useState<EditorImageKind | null>(null);
  // Always the latest list, for work that outlives a render (uploads, drops).
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  });

  const ofKind = (kind: EditorImageKind) =>
    images.filter((image) => image.kind === kind);

  function say(kind: Notice["kind"], text: string) {
    setNotice({ kind, text });
  }

  function refusal(reason: string): string {
    const known = t.refused as Record<string, string>;
    return known[reason] ?? t.refused.failed;
  }

  async function uploadOne(
    file: File,
    kind: EditorImageKind,
  ): Promise<boolean> {
    if (!artworkId) return false;
    const contentType = contentTypeOf(file);
    const check = validateUpload({ contentType, size: file.size });
    if (!check.ok) {
      say("error", refusal(check.reason));
      return false;
    }
    setBusy({ kind, phase: "uploading" });
    const request = await requestImageUploadAction(artworkId, {
      contentType,
      size: file.size,
    });
    if (!request.ok) {
      say("error", refusal(request.reason));
      return false;
    }
    // Straight to the private bucket: the file never passes through the server.
    const { error } = await createBrowserSupabase()
      .storage.from("originals")
      .uploadToSignedUrl(request.path, request.token, file, { contentType });
    if (error) {
      say("error", t.refused.failed);
      return false;
    }
    setBusy({ kind, phase: "processing" });
    const done = await finalizeImageUploadAction(artworkId, kind, request.path);
    if (!done.ok) {
      say("error", refusal(done.reason));
      return false;
    }
    onImages(mergeImageTexts(latest.current, done.images));
    return true;
  }

  async function uploadAll(files: readonly File[], kind: EditorImageKind) {
    if (files.length === 0 || busy) return;
    const batch = kind === "main" ? files.slice(0, 1) : files;
    let added = false;
    try {
      for (const file of batch) {
        if (await uploadOne(file, kind)) added = true;
        else break;
      }
    } catch {
      say("error", t.refused.failed);
      added = false;
    } finally {
      setBusy(null);
    }
    if (added) say("ok", t.uploaded);
  }

  function onChoose(
    event: ChangeEvent<HTMLInputElement>,
    kind: EditorImageKind,
  ) {
    const files = Array.from(event.target.files ?? []);
    // Reset so choosing the same file again still fires a change.
    event.target.value = "";
    void uploadAll(files, kind);
  }

  function onDropFiles(event: DragEvent, kind: EditorImageKind) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setFileOver(null);
    void uploadAll(Array.from(event.dataTransfer.files), kind);
  }

  async function remove(image: EditorImage) {
    if (!artworkId) return;
    setConfirmId(null);
    try {
      const result = await removeImageAction(artworkId, image.id);
      if (!result.ok) {
        say("error", t.removeFailed);
        return;
      }
      onImages(mergeImageTexts(latest.current, result.images));
      say("ok", t.removed);
    } catch {
      say("error", t.removeFailed);
    }
  }

  /** Optimistic: show the new order now, then save it (and undo if that fails). */
  async function commitOrder(kind: EditorImageKind, ids: string[]) {
    if (!artworkId) return;
    const before = latest.current;
    const byId = new Map(before.map((image) => [image.id, image]));
    const reordered = ids.flatMap((id) => byId.get(id) ?? []);
    const others = before.filter((image) => image.kind !== kind);
    onImages([...others, ...reordered]);
    try {
      const result = await reorderImagesAction(artworkId, kind, ids);
      if (!result.ok) throw new Error(result.reason);
      onImages(mergeImageTexts(latest.current, result.images));
    } catch {
      onImages([...before]);
      say("error", t.reorderFailed);
    }
  }

  function move(kind: EditorImageKind, id: string, delta: -1 | 1) {
    const ids = ofKind(kind).map((image) => image.id);
    const next = moveId(ids, id, delta);
    if (next.join() === ids.join()) return;
    void commitOrder(kind, next);
    setNotice({
      kind: "ok",
      text: fill(t.moved, { n: String(next.indexOf(id) + 1) }),
    });
  }

  function dropOn(kind: EditorImageKind, targetId: string) {
    const ids = ofKind(kind).map((image) => image.id);
    const from = dragId ? ids.indexOf(dragId) : -1;
    const to = ids.indexOf(targetId);
    setDragId(null);
    setOverId(null);
    if (from === -1 || to === -1 || from === to) return;
    const next = moveItem(ids, from, to);
    void commitOrder(kind, next);
    setNotice({
      kind: "ok",
      text: fill(t.moved, { n: String(to + 1) }),
    });
  }

  function picker(kind: EditorImageKind, label: string, hint: string) {
    const disabled = busy !== null;
    const phase = busy?.kind === kind ? busy.phase : null;
    return (
      <label
        className={cx(styles.tile, fileOver === kind && styles.tileOver)}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setFileOver(kind);
        }}
        onDragLeave={() => setFileOver(null)}
        onDrop={(event) => onDropFiles(event, kind)}
      >
        <input
          type="file"
          className={styles.fileInput}
          accept={UPLOAD_ACCEPT}
          multiple={kind !== "main"}
          disabled={disabled}
          data-testid={`upload-${kind}`}
          onChange={(event) => onChoose(event, kind)}
        />
        <span className={styles.tileBody}>
          <span className={styles.tileLabel}>
            {phase === "uploading"
              ? t.uploading
              : phase === "processing"
                ? t.processing
                : label}
          </span>
          <span className={styles.tileHint}>
            {hint} · {t.types}
          </span>
        </span>
      </label>
    );
  }

  function removeControl(image: EditorImage, label: string): ReactNode {
    return (
      <button
        type="button"
        className={cx(styles.control, styles.danger)}
        aria-label={label}
        aria-expanded={confirmId === image.id}
        onClick={() => setConfirmId(image.id)}
      >
        {t.remove}
      </button>
    );
  }

  function confirmRow(image: EditorImage): ReactNode {
    if (confirmId !== image.id) return null;
    return (
      <div
        role="group"
        aria-label={t.removeQuestion}
        className={styles.confirm}
        onKeyDown={(event) => {
          if (event.key === "Escape") setConfirmId(null);
        }}
      >
        <p>{t.removeQuestion}</p>
        <div className={styles.confirmButtons}>
          <button
            type="button"
            autoFocus
            className={styles.confirmNo}
            onClick={() => setConfirmId(null)}
          >
            {t.removeNo}
          </button>
          <button
            type="button"
            className={styles.confirmYes}
            onClick={() => void remove(image)}
          >
            {t.removeYes}
          </button>
        </div>
      </div>
    );
  }

  function list(kind: "process" | "detail") {
    const items = ofKind(kind);
    if (items.length === 0) return null;
    const kindLabel = kind === "process" ? t.process : t.detail;
    return (
      <ol
        className={styles.pictureList}
        aria-label={fill(t.listLabel, { kind: kindLabel })}
        data-testid={`list-${kind}`}
      >
        {items.map((image, index) => {
          const n = index + 1;
          const texts = image.texts[locale];
          return (
            <li
              key={image.id}
              className={cx(
                styles.picture,
                overId === image.id &&
                  dragId !== image.id &&
                  styles.pictureOver,
                dragId === image.id && styles.pictureDragging,
              )}
              data-testid="picture"
              data-image-id={image.id}
              onDragOver={(event) => {
                if (!dragId) return;
                event.preventDefault();
                setOverId(image.id);
              }}
              onDrop={(event) => {
                if (!dragId) return;
                event.preventDefault();
                dropOn(kind, image.id);
              }}
            >
              <Thumb image={image} />
              <div className={styles.pictureFields}>
                <TextField
                  variant="studio"
                  label={`${t.caption} · ${locale.toUpperCase()}`}
                  value={texts.caption}
                  maxLength={200}
                  onChange={(event) =>
                    onText(image.id, locale, "caption", event.target.value)
                  }
                />
                <TextField
                  variant="studio"
                  label={`${t.alt} · ${locale.toUpperCase()}`}
                  value={texts.alt}
                  maxLength={500}
                  onChange={(event) =>
                    onText(image.id, locale, "alt", event.target.value)
                  }
                />
              </div>
              <div className={styles.pictureControls}>
                <span
                  className={cx(styles.control, styles.handle)}
                  role="img"
                  aria-label={fill(t.dragHandle, { n: String(n) })}
                  draggable
                  onDragStart={(event) => {
                    setDragId(image.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", image.id);
                    const row = event.currentTarget.closest("li");
                    if (row) event.dataTransfer.setDragImage(row, 0, 0);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                >
                  ⠿
                </span>
                <button
                  type="button"
                  className={styles.control}
                  aria-label={fill(t.moveEarlier, { n: String(n) })}
                  disabled={index === 0}
                  onClick={() => move(kind, image.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.control}
                  aria-label={fill(t.moveLater, { n: String(n) })}
                  disabled={index === items.length - 1}
                  onClick={() => move(kind, image.id, 1)}
                >
                  ↓
                </button>
                {removeControl(image, fill(t.removeLabel, { n: String(n) }))}
              </div>
              {confirmRow(image)}
            </li>
          );
        })}
      </ol>
    );
  }

  const main = ofKind("main")[0];

  return (
    <section className={styles.section} aria-labelledby="editor-pictures">
      <h2 id="editor-pictures" className={styles.sectionTitle}>
        {t.title}
      </h2>
      <div role="status" data-testid="pictures-status">
        {notice ? (
          <p
            className={cx(
              styles.pictureNotice,
              notice.kind === "error" && styles.pictureNoticeError,
            )}
          >
            {notice.kind === "ok" ? "✓ " : null}
            {notice.text}
          </p>
        ) : null}
      </div>
      {artworkId === null ? (
        <p className={styles.note}>{t.saveFirst}</p>
      ) : (
        <div className={styles.slots}>
          <div className={styles.slot}>
            {picker("main", main ? t.replace : t.main, t.mainHint)}
            {main ? (
              <ul className={styles.pictureList} aria-label={t.main}>
                <li className={styles.picture} data-testid="main-picture">
                  <Thumb image={main} />
                  <div className={styles.pictureFields}>
                    <span className={styles.tileLabel}>{t.mainAlt}</span>
                  </div>
                  <div className={styles.pictureControls}>
                    {removeControl(main, t.removeMain)}
                  </div>
                  {confirmRow(main)}
                </li>
              </ul>
            ) : null}
          </div>
          <div className={styles.slot}>
            {picker("process", t.process, t.processHint)}
            {list("process")}
          </div>
          <div className={styles.slot}>
            {picker("detail", t.detail, t.detailHint)}
            {list("detail")}
          </div>
          <div className={styles.tile}>
            <span className={styles.tileLabel}>{t.downloads}</span>
            <span className={styles.tileHint}>{t.downloadsHint}</span>
          </div>
        </div>
      )}
    </section>
  );
}
