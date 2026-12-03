"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
} from "react";
import { Select, TextField, Toggle } from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import { ROOM_BLOCK_COLOR } from "@/shared/design-system/rooms";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { buildSrcSet } from "@/modules/media/domain/srcset";
import { sketchRotation } from "@/modules/sketchbook/domain/rotation";
import { RATIOS, type Ratio } from "@/shared/domain/ratio";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { createBrowserSupabase } from "@/shared/supabase/browser";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { UPLOAD_ACCEPT, validateUpload } from "../domain/media-pipeline";
import { moveId } from "../domain/reorder";
import { selectableRooms } from "../domain/room-options";
import type { StudioSketch } from "../domain/sketch-admin-model";
import { fill, type StudioMessages } from "../messages";
import {
  finalizeSketchUploadAction,
  removeSketchAction,
  reorderSketchesAction,
  requestSketchUploadAction,
  saveSketchAction,
  type SketchesResult,
} from "./sketch-actions";
import { contentTypeOf } from "./upload-file";
import styles from "./SketchbookManager.module.css";

type T = StudioMessages["sketchbook"];

interface Notice {
  readonly kind: "ok" | "error";
  readonly text: string;
}

const ROOM_OPTIONS = selectableRooms();

export interface SketchbookManagerProps {
  initial: StudioSketch[];
  /** Names the rooms in the selects. */
  roomNames: Record<string, string>;
  t: T;
}

function thumbSources(variants: Readonly<Record<string, string>>) {
  const { url } = getSupabaseEnv();
  return buildSrcSet(variants, (path) => buildPublicMediaUrl(url, path));
}

export function SketchbookManager({
  initial,
  roomNames,
  t,
}: SketchbookManagerProps) {
  const [sketches, setSketches] = useState(initial);
  const [notice, setNotice] = useState<Notice | null>(null);

  const say = (kind: Notice["kind"], text: string) => setNotice({ kind, text });

  async function move(id: string, delta: -1 | 1) {
    const ids = sketches.map((s) => s.id);
    const next = moveId(ids, id, delta);
    if (next.join() === ids.join()) return;
    const before = sketches;
    const byId = new Map(sketches.map((s) => [s.id, s]));
    setSketches(next.flatMap((key) => byId.get(key) ?? []));
    say("ok", fill(t.moved, { n: String(next.indexOf(id) + 1) }));
    try {
      const result = await reorderSketchesAction(next);
      if (!result.ok) throw new Error(result.kind);
      setSketches(result.sketches);
    } catch {
      setSketches(before);
      say("error", t.reorderFailed);
    }
  }

  return (
    <div>
      <div className={styles.head}>
        <h1 className={styles.title}>{t.title}</h1>
      </div>

      <div role="status" data-testid="sketchbook-status">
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

      <AddSketch
        t={t}
        onAdded={(list) => {
          setSketches(list);
          say("ok", t.added);
        }}
        onError={(text) => say("error", text)}
      />

      {sketches.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <>
          <p className={styles.note}>{t.rotationNote}</p>
          <ol className={styles.list} aria-label={t.listLabel}>
            {sketches.map((sketch, index) => (
              <SketchRow
                key={sketch.id}
                sketch={sketch}
                index={index}
                count={sketches.length}
                roomNames={roomNames}
                t={t}
                onMove={(delta) => void move(sketch.id, delta)}
                onList={(list) => setSketches(list)}
                onNotice={say}
              />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

// --- Add a sketch -----------------------------------------------------------

type Draft = Record<Locale, string>;

function AddSketch({
  t,
  onAdded,
  onError,
}: {
  t: T;
  onAdded: (sketches: StudioSketch[]) => void;
  onError: (text: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [captions, setCaptions] = useState<Draft>({ en: "", es: "" });
  const [phase, setPhase] = useState<"uploading" | "processing" | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function refusal(reason: string): string {
    const known = t.refused as Record<string, string>;
    return known[reason] ?? t.refused.failed;
  }

  function pick(next: File | undefined) {
    if (!next) return;
    const check = validateUpload({
      contentType: contentTypeOf(next),
      size: next.size,
    });
    if (!check.ok) {
      onError(refusal(check.reason));
      return;
    }
    setFile(next);
  }

  function onChoose(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    event.target.value = "";
    pick(next);
  }

  function onDrop(event: DragEvent) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setOver(false);
    pick(event.dataTransfer.files[0]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (phase) return;
    if (!file) {
      onError(t.noFile);
      return;
    }
    if (captions.en.trim() === "" && captions.es.trim() === "") {
      onError(t.refused.needsCaption);
      return;
    }
    try {
      const contentType = contentTypeOf(file);
      setPhase("uploading");
      const request = await requestSketchUploadAction({
        contentType,
        size: file.size,
      });
      if (!request.ok) {
        onError(refusal(request.reason));
        return;
      }
      // Straight to the private bucket: the file never passes through the server.
      const { error } = await createBrowserSupabase()
        .storage.from("originals")
        .uploadToSignedUrl(request.path, request.token, file, { contentType });
      if (error) {
        onError(t.refused.failed);
        return;
      }
      setPhase("processing");
      const done = await finalizeSketchUploadAction(request.path, {
        en: { caption: captions.en, alt: "" },
        es: { caption: captions.es, alt: "" },
      });
      if (!done.ok) {
        onError(
          done.kind === "invalid" ? t.refused.needsCaption : refusal(done.kind),
        );
        return;
      }
      setFile(null);
      setCaptions({ en: "", es: "" });
      onAdded(done.sketches);
    } catch {
      onError(t.refused.failed);
    } finally {
      setPhase(null);
    }
  }

  const busy = phase !== null;
  return (
    <form className={styles.add} onSubmit={submit} noValidate>
      <h2 className={styles.addTitle}>{t.addTitle}</h2>
      <label
        className={cx(styles.drop, over && styles.dropOver)}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <input
          ref={input}
          type="file"
          className={styles.fileInput}
          accept={UPLOAD_ACCEPT}
          disabled={busy}
          data-testid="upload-sketch"
          onChange={onChoose}
        />
        <span className={styles.dropBody}>
          <span className={styles.dropLabel}>
            {phase === "uploading"
              ? t.uploading
              : phase === "processing"
                ? t.processing
                : file
                  ? fill(t.picked, { name: file.name })
                  : t.choose}
          </span>
          <span className={styles.dropHint}>
            {t.dropHere} · {t.types}
          </span>
        </span>
      </label>
      <div className={styles.captions}>
        {LOCALES.map((code) => (
          <TextField
            key={code}
            variant="studio"
            label={`${t.captionLabel} · ${code.toUpperCase()}`}
            value={captions[code]}
            maxLength={200}
            hint={code === "en" ? t.captionHint : undefined}
            onChange={(event) =>
              setCaptions((c) => ({ ...c, [code]: event.target.value }))
            }
          />
        ))}
      </div>
      <div>
        <button type="submit" className={styles.save} disabled={busy}>
          {busy ? t.adding : t.add}
        </button>
      </div>
    </form>
  );
}

// --- One sketch ---------------------------------------------------------------

interface RowForm {
  ratio: Ratio;
  room: string;
  tape: boolean;
  published: boolean;
  en: { caption: string; alt: string };
  es: { caption: string; alt: string };
}

function toRowForm(sketch: StudioSketch): RowForm {
  return {
    ratio: sketch.ratio,
    room: sketch.room,
    tape: sketch.tape,
    published: sketch.published,
    en: { ...sketch.texts.en },
    es: { ...sketch.texts.es },
  };
}

function SketchRow({
  sketch,
  index,
  count,
  roomNames,
  t,
  onMove,
  onList,
  onNotice,
}: {
  sketch: StudioSketch;
  index: number;
  count: number;
  roomNames: Record<string, string>;
  t: T;
  onMove: (delta: -1 | 1) => void;
  onList: (sketches: StudioSketch[]) => void;
  onNotice: (kind: Notice["kind"], text: string) => void;
}) {
  const [form, setForm] = useState<RowForm>(() => toRowForm(sketch));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const n = String(index + 1);
  const sources = thumbSources(sketch.variants);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result: SketchesResult = await saveSketchAction(sketch.id, form);
      if (!result.ok) {
        setError(result.kind === "invalid" ? t.fixBelow : t.saveFailed);
        return;
      }
      onList(result.sketches);
      setSaved(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 2400);
    } catch {
      setError(t.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setConfirming(false);
    try {
      const result = await removeSketchAction(sketch.id);
      if (!result.ok) {
        onNotice("error", t.deleteFailed);
        return;
      }
      onList(result.sketches);
      onNotice("ok", t.deleted);
    } catch {
      onNotice("error", t.deleteFailed);
    }
  }

  const label = fill(t.itemLabel, { n });
  return (
    <li
      className={styles.row}
      data-testid="sketch-row"
      data-sketch-id={sketch.id}
    >
      <form
        className={styles.rowForm}
        onSubmit={save}
        noValidate
        aria-label={label}
      >
        <span
          className={styles.thumb}
          style={
            {
              "--block": ROOM_BLOCK_COLOR[sketch.room],
              "--rot": `${sketchRotation(sketch.id)}deg`,
            } as CSSProperties
          }
        >
          {sources ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={sources.src}
              srcSet={sources.srcSet}
              sizes="120px"
              alt=""
              loading="lazy"
            />
          ) : null}
        </span>

        <div className={styles.fields}>
          {LOCALES.map((code) => (
            <div key={code} className={styles.pair}>
              <TextField
                variant="studio"
                label={`${t.captionLabel} · ${code.toUpperCase()}`}
                value={form[code].caption}
                maxLength={200}
                onChange={(event) =>
                  setForm((c) => ({
                    ...c,
                    [code]: { ...c[code], caption: event.target.value },
                  }))
                }
              />
              <TextField
                variant="studio"
                label={`${t.altLabel} · ${code.toUpperCase()}`}
                value={form[code].alt}
                maxLength={500}
                onChange={(event) =>
                  setForm((c) => ({
                    ...c,
                    [code]: { ...c[code], alt: event.target.value },
                  }))
                }
              />
            </div>
          ))}
          <div className={styles.options}>
            <Select
              variant="studio"
              label={t.ratio}
              value={form.ratio}
              onChange={(event) =>
                setForm((c) => ({ ...c, ratio: event.target.value as Ratio }))
              }
            >
              {RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio.replace("/", ":")}
                </option>
              ))}
            </Select>
            <Select
              variant="studio"
              label={t.room}
              value={form.room}
              onChange={(event) =>
                setForm((c) => ({ ...c, room: event.target.value }))
              }
            >
              {ROOM_OPTIONS.map((room) => (
                <option key={room} value={room}>
                  {roomNames[room] ?? room}
                </option>
              ))}
            </Select>
            <Toggle
              className={styles.toggle}
              label={t.tape}
              checked={form.tape}
              onChange={(event) =>
                setForm((c) => ({ ...c, tape: event.target.checked }))
              }
            />
            <Toggle
              className={styles.toggle}
              label={t.published}
              checked={form.published}
              onChange={(event) =>
                setForm((c) => ({ ...c, published: event.target.checked }))
              }
            />
          </div>
          {error ? (
            <p role="alert" className={styles.rowError}>
              {error}
            </p>
          ) : null}
          <div className={styles.rowActions}>
            <button type="submit" className={styles.save} disabled={busy}>
              {busy ? t.saving : t.save}
            </button>
            <span role="status" className={styles.status}>
              {saved ? <span className={styles.saved}>✓ {t.saved}</span> : null}
            </span>
          </div>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.control}
            aria-label={fill(t.moveEarlier, { n })}
            aria-disabled={index === 0 ? true : undefined}
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.control}
            aria-label={fill(t.moveLater, { n })}
            aria-disabled={index === count - 1 ? true : undefined}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className={cx(styles.control, styles.danger)}
            aria-label={fill(t.deleteLabel, { n })}
            aria-expanded={confirming}
            onClick={() => setConfirming(true)}
          >
            {t.delete}
          </button>
        </div>
      </form>

      {confirming ? (
        <div
          role="group"
          aria-label={t.confirmQuestion}
          className={styles.confirm}
          onKeyDown={(event) => {
            if (event.key === "Escape") setConfirming(false);
          }}
        >
          <p>{t.confirmQuestion}</p>
          <div className={styles.confirmButtons}>
            <button
              type="button"
              autoFocus
              className={styles.confirmNo}
              onClick={() => setConfirming(false)}
            >
              {t.confirmNo}
            </button>
            <button
              type="button"
              className={styles.confirmYes}
              onClick={() => void remove()}
            >
              {t.confirmYes}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
