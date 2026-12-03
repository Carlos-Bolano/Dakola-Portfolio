"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Toggle, TextArea, TextField } from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import { ROOM_THEME, ROOM_BLOCK_COLOR } from "@/shared/design-system/rooms";
import { isCollectionLocaleComplete } from "@/modules/collections/domain/completeness";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import { getSupabaseEnv } from "@/shared/supabase/env";
import {
  collectionDisplayName,
  toCollectionForm,
  type StudioCollection,
} from "../domain/collection-admin-model";
import {
  emptyCollectionForm,
  type CollectionFormInput,
  type CollectionLocaleFieldName,
} from "../domain/collection-form";
import { moveId } from "../domain/reorder";
import { selectableRooms } from "../domain/room-options";
import { slugify } from "../domain/slugify";
import { fill, type StudioMessages } from "../messages";
import {
  deleteCollectionAction,
  reorderCollectionsAction,
  saveCollectionAction,
  setCollectionPublishedAction,
  type CollectionsResult,
} from "./collection-actions";
import styles from "./CollectionsManager.module.css";

type T = StudioMessages["collections"];
type Selection = string | "new" | null;
type Errors = Partial<Record<string, string>>;

interface Notice {
  readonly kind: "ok" | "error";
  readonly text: string;
}

export interface CollectionsManagerProps {
  initial: StudioCollection[];
  /** The studio language: names in the list and the tab that opens first. */
  locale: Locale;
  t: T;
}

const ROOM_OPTIONS = selectableRooms();

function snapshot(form: CollectionFormInput) {
  return JSON.stringify(form);
}

function thumbUrl(path: string | null): string | null {
  if (!path) return null;
  return buildPublicMediaUrl(getSupabaseEnv().url, path);
}

export function CollectionsManager({
  initial,
  locale,
  t,
}: CollectionsManagerProps) {
  const [collections, setCollections] = useState(initial);
  const [selected, setSelected] = useState<Selection>(initial[0]?.id ?? null);
  const [form, setForm] = useState<CollectionFormInput>(() =>
    initial[0] ? toCollectionForm(initial[0]) : emptyCollectionForm(),
  );
  const [baseline, setBaseline] = useState(() => snapshot(form));
  const [active, setActive] = useState<Locale>(locale);
  // A slug follows the name only while the collection is new and it is untouched.
  const [touched, setTouched] = useState<Record<Locale, boolean>>({
    en: true,
    es: true,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saved, setSaved] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(savedTimer.current), []);
  useEffect(() => {
    if (banner) bannerRef.current?.focus();
  }, [banner]);

  const isNew = selected === "new";
  const current = collections.find((c) => c.id === selected) ?? null;
  const dirty = snapshot(form) !== baseline;
  const nameOf = (c: StudioCollection) =>
    collectionDisplayName(c, locale, t.untitled);

  function resetEditor(next: Selection, source: StudioCollection | null) {
    const nextForm = source ? toCollectionForm(source) : emptyCollectionForm();
    setSelected(next);
    setForm(nextForm);
    setBaseline(snapshot(nextForm));
    setTouched(
      next === "new" ? { en: false, es: false } : { en: true, es: true },
    );
    setErrors({});
    setBanner(null);
    setSaved(false);
    setCoverOpen(false);
    setConfirming(false);
  }

  function say(kind: Notice["kind"], text: string) {
    setNotice({ kind, text });
  }

  function failure(result: Exclude<CollectionsResult, { ok: true }>): string {
    if (result.kind === "needsName") return t.needsName;
    if (result.kind === "hasArtworks") {
      return fill(t.blocked, {
        name: current ? nameOf(current) : "",
        n: String(result.artworkCount),
      });
    }
    return t.statusFailed;
  }

  // --- Editing ------------------------------------------------------------

  function setField(
    code: Locale,
    name: CollectionLocaleFieldName,
    value: string,
  ) {
    setForm((c) => ({
      ...c,
      [code]: {
        ...c[code],
        [name]: value,
        ...(name === "name" && !touched[code] && { slug: slugify(value) }),
      },
    }));
    if (name === "slug") setTouched((c) => ({ ...c, [code]: true }));
  }

  function errorText(path: string): string | undefined {
    const code = errors[path];
    if (!code) return undefined;
    if (code === "taken") return t.errors.slugTaken;
    if (code === "required") return t.errors.required;
    if (code === "tooLong") return t.errors.tooLong;
    if (code === "slugFormat") return t.errors.slugFormat;
    return path === "coverArtworkId" ? t.errors.coverInvalid : t.errors.invalid;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setBanner(null);
    startTransition(async () => {
      let result: CollectionsResult;
      try {
        result = await saveCollectionAction(isNew ? null : selected, form);
      } catch {
        setBanner(t.errors.saveFailed);
        return;
      }
      if (!result.ok) {
        if (result.kind === "invalid") {
          setErrors(result.errors as Errors);
          const first = Object.keys(result.errors)[0] ?? "";
          if (first.startsWith("es.")) setActive("es");
          else if (first.startsWith("en.")) setActive("en");
          setBanner(t.errors.fixBelow);
          return;
        }
        setBanner(failure(result));
        return;
      }
      setErrors({});
      setCollections(result.collections);
      const savedCollection =
        result.collections.find((c) => c.id === result.id) ?? null;
      if (savedCollection) {
        const nextForm = toCollectionForm(savedCollection);
        setSelected(savedCollection.id);
        setForm(nextForm);
        setBaseline(snapshot(nextForm));
        setTouched({ en: true, es: true });
      }
      setSaved(true);
      clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSaved(false), 2400);
    });
  }

  // --- List actions ---------------------------------------------------------

  async function move(id: string, delta: -1 | 1) {
    const ids = collections.map((c) => c.id);
    const next = moveId(ids, id, delta);
    if (next.join() === ids.join()) return;
    const before = collections;
    const byId = new Map(collections.map((c) => [c.id, c]));
    setCollections(next.flatMap((key) => byId.get(key) ?? []));
    const moved = byId.get(id);
    if (moved) {
      say(
        "ok",
        fill(t.moved, { name: nameOf(moved), n: String(next.indexOf(id) + 1) }),
      );
    }
    try {
      const result = await reorderCollectionsAction(next);
      if (!result.ok) throw new Error(result.kind);
      setCollections(result.collections);
    } catch {
      setCollections(before);
      say("error", t.statusFailed);
    }
  }

  async function flip(collection: StudioCollection, published: boolean) {
    const before = collections;
    setCollections((list) =>
      list.map((c) => (c.id === collection.id ? { ...c, published } : c)),
    );
    try {
      const result = await setCollectionPublishedAction(
        collection.id,
        published,
      );
      if (!result.ok) {
        setCollections(before);
        say("error", failure(result));
        return;
      }
      setCollections(result.collections);
    } catch {
      setCollections(before);
      say("error", t.statusFailed);
    }
  }

  function askDelete() {
    if (!current) return;
    if (current.artworkCount > 0) {
      // The server refuses too; saying it here saves a click.
      say(
        "error",
        fill(t.blocked, {
          name: nameOf(current),
          n: String(current.artworkCount),
        }),
      );
      return;
    }
    setConfirming(true);
  }

  async function confirmDelete() {
    if (!current) return;
    const name = nameOf(current);
    setConfirming(false);
    try {
      const result = await deleteCollectionAction(current.id);
      if (!result.ok) {
        say("error", failure(result));
        return;
      }
      setCollections(result.collections);
      const next = result.collections[0] ?? null;
      resetEditor(next ? next.id : null, next);
      say("ok", fill(t.deleted, { name }));
    } catch {
      say("error", t.statusFailed);
    }
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = LOCALES[(LOCALES.indexOf(active) + 1) % LOCALES.length];
    if (!next) return;
    setActive(next);
    document.getElementById(`collection-tab-${next}`)?.focus();
  }

  // --- Render -----------------------------------------------------------------

  const title = isNew ? t.newTitle : current ? nameOf(current) : t.newTitle;
  const coverArtwork = current?.artworks.find(
    (a) => a.id === form.coverArtworkId,
  );
  const coverSource =
    coverArtwork ?? current?.artworks.find((a) => a.thumbnailPath) ?? null;
  const coverImage = thumbUrl(coverSource?.thumbnailPath ?? null);
  const roomColor =
    ROOM_BLOCK_COLOR[form.room as keyof typeof ROOM_BLOCK_COLOR] ??
    ROOM_BLOCK_COLOR.petrol;
  const count = (n: number) => fill(n === 1 ? t.one : t.many, { n: String(n) });

  const complete = (code: Locale) => isCollectionLocaleComplete(form[code]);

  return (
    <div>
      <div className={styles.head}>
        <h1 className={styles.title}>{t.title}</h1>
        <button
          type="button"
          className={styles.add}
          onClick={() => resetEditor("new", null)}
        >
          {t.add}
        </button>
      </div>

      <div role="status" data-testid="collections-status">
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

      <div className={styles.grid}>
        {collections.length === 0 ? (
          <p className={styles.empty}>{t.empty}</p>
        ) : (
          <ol className={styles.list} aria-label={t.listLabel}>
            {collections.map((collection, index) => {
              const name = nameOf(collection);
              return (
                <li
                  key={collection.id}
                  className={cx(
                    styles.row,
                    collection.id === selected && styles.rowSelected,
                  )}
                  data-testid="collection-row"
                >
                  <span className={styles.movers}>
                    <button
                      type="button"
                      className={styles.mover}
                      aria-label={fill(t.moveUp, { name })}
                      aria-disabled={index === 0 ? true : undefined}
                      onClick={() => void move(collection.id, -1)}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      className={styles.mover}
                      aria-label={fill(t.moveDown, { name })}
                      aria-disabled={
                        index === collections.length - 1 ? true : undefined
                      }
                      onClick={() => void move(collection.id, 1)}
                    >
                      ▼
                    </button>
                  </span>
                  <span
                    aria-hidden="true"
                    className={styles.swatch}
                    style={
                      {
                        background: ROOM_BLOCK_COLOR[collection.room],
                      } as CSSProperties
                    }
                  />
                  <button
                    type="button"
                    className={styles.pick}
                    aria-current={collection.id === selected ? true : undefined}
                    onClick={() => resetEditor(collection.id, collection)}
                  >
                    <span className={styles.pickName}>{name}</span>
                    <span className={styles.pickMeta}>
                      {String(index + 1).padStart(2, "0")} ·{" "}
                      {count(collection.artworkCount)}
                    </span>
                  </button>
                  <Toggle
                    className={styles.pubToggle}
                    label={collection.published ? t.published : t.hidden}
                    aria-label={fill(t.switchLabel, { name })}
                    checked={collection.published}
                    onChange={(event) =>
                      void flip(collection, event.target.checked)
                    }
                  />
                </li>
              );
            })}
          </ol>
        )}

        {selected !== null ? (
          <form
            className={styles.editor}
            onSubmit={submit}
            noValidate
            aria-label={t.editorLabel}
            data-testid="collection-editor"
          >
            <h2 className={styles.editorTitle}>{title}</h2>

            {banner ? (
              <div
                ref={bannerRef}
                role="alert"
                tabIndex={-1}
                className={styles.banner}
              >
                {banner}
              </div>
            ) : null}

            <div role="tablist" aria-label={t.tabs} className={styles.tabs}>
              {LOCALES.map((code) => (
                <button
                  key={code}
                  id={`collection-tab-${code}`}
                  type="button"
                  role="tab"
                  aria-selected={active === code}
                  aria-controls="collection-panel"
                  tabIndex={active === code ? 0 : -1}
                  className={styles.tab}
                  onClick={() => setActive(code)}
                  onKeyDown={onTabKey}
                >
                  {code.toUpperCase()}
                  {complete(code) ? " ✓" : ` · ${t.draftWord}`}
                </button>
              ))}
            </div>
            <div
              id="collection-panel"
              role="tabpanel"
              aria-labelledby={`collection-tab-${active}`}
              className={styles.panel}
            >
              <TextField
                variant="studio"
                label={`${t.name} · ${active.toUpperCase()}`}
                value={form[active].name}
                error={errorText(`${active}.name`)}
                onChange={(event) =>
                  setField(active, "name", event.target.value)
                }
              />
              <TextField
                variant="studio"
                label={`${t.slug} · ${active.toUpperCase()}`}
                value={form[active].slug}
                error={errorText(`${active}.slug`)}
                spellCheck={false}
                autoCapitalize="none"
                onChange={(event) =>
                  setField(active, "slug", event.target.value)
                }
              />
              <TextArea
                variant="studio"
                label={`${t.description} · ${active.toUpperCase()}`}
                rows={3}
                value={form[active].description}
                error={errorText(`${active}.description`)}
                onChange={(event) =>
                  setField(active, "description", event.target.value)
                }
              />
            </div>

            <div className={styles.facts}>
              <div className={styles.group}>
                <span className={styles.groupLabel} id="collection-cover-label">
                  {t.cover}
                </span>
                <button
                  type="button"
                  className={styles.coverTile}
                  style={{ background: roomColor } as CSSProperties}
                  aria-labelledby="collection-cover-label collection-cover-change"
                  aria-expanded={coverOpen}
                  disabled={isNew}
                  onClick={() => setCoverOpen((open) => !open)}
                >
                  {coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverImage} alt="" />
                  ) : null}
                  <span
                    id="collection-cover-change"
                    className={styles.coverChip}
                  >
                    {coverOpen ? t.coverClose : t.coverChange}
                  </span>
                </button>
                {errorText("coverArtworkId") ? (
                  <p className={styles.fieldError}>
                    {errorText("coverArtworkId")}
                  </p>
                ) : null}
              </div>

              <div
                className={styles.group}
                role="radiogroup"
                aria-labelledby="collection-room-label"
              >
                <span className={styles.groupLabel} id="collection-room-label">
                  {t.room}
                </span>
                <div className={styles.rooms}>
                  {ROOM_OPTIONS.map((room) => {
                    const label =
                      t.roomNames[room as keyof typeof t.roomNames] ?? room;
                    const on = form.room === room;
                    return (
                      <button
                        key={room}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={label}
                        title={label}
                        className={cx(styles.room, on && styles.roomOn)}
                        style={
                          { background: ROOM_THEME[room].bg } as CSSProperties
                        }
                        onClick={() => setForm((c) => ({ ...c, room }))}
                      >
                        {on ? (
                          <span
                            aria-hidden="true"
                            style={{ color: ROOM_THEME[room].fg }}
                          >
                            ✓
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <TextField
                variant="studio"
                className={styles.orderField}
                label={t.order}
                hint={t.orderHint}
                readOnly
                value={
                  current
                    ? String(
                        collections.findIndex((c) => c.id === current.id) + 1,
                      )
                    : String(collections.length + 1)
                }
              />
            </div>

            {coverOpen && current ? (
              <div
                role="radiogroup"
                aria-label={t.coverPicker}
                className={styles.coverPicker}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.coverArtworkId === ""}
                  className={cx(
                    styles.coverOption,
                    form.coverArtworkId === "" && styles.coverOptionOn,
                  )}
                  onClick={() => setForm((c) => ({ ...c, coverArtworkId: "" }))}
                >
                  <span className={styles.coverOptionBlock} />
                  <span>{t.coverAuto}</span>
                </button>
                {current.artworks.length === 0 ? (
                  <p className={styles.note}>{t.coverNone}</p>
                ) : null}
                {current.artworks.map((artwork) => {
                  const src = thumbUrl(artwork.thumbnailPath);
                  const on = form.coverArtworkId === artwork.id;
                  return (
                    <button
                      key={artwork.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={cx(
                        styles.coverOption,
                        on && styles.coverOptionOn,
                      )}
                      onClick={() =>
                        setForm((c) => ({ ...c, coverArtworkId: artwork.id }))
                      }
                    >
                      <span
                        className={styles.coverOptionBlock}
                        style={{ background: roomColor } as CSSProperties}
                      >
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt="" loading="lazy" />
                        ) : null}
                      </span>
                      <span>{artwork.title || t.untitled}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {isNew ? <p className={styles.note}>{t.coverSaveFirst}</p> : null}

            <div className={styles.actions}>
              <button type="submit" className={styles.save} disabled={pending}>
                {pending ? t.saving : t.save}
              </button>
              {!isNew ? (
                <button
                  type="button"
                  className={styles.delete}
                  aria-expanded={confirming}
                  onClick={askDelete}
                >
                  {t.delete}
                </button>
              ) : null}
              <span role="status" className={styles.status}>
                {saved ? (
                  <span className={styles.saved}>✓ {t.saved}</span>
                ) : dirty ? (
                  <span className={styles.unsaved}>{t.unsaved}</span>
                ) : null}
              </span>
            </div>

            {confirming && current ? (
              <div
                role="group"
                aria-label={fill(t.confirmQuestion, { name: nameOf(current) })}
                className={styles.confirm}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setConfirming(false);
                }}
              >
                <p>{fill(t.confirmQuestion, { name: nameOf(current) })}</p>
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
                    onClick={() => void confirmDelete()}
                  >
                    {t.confirmYes}
                  </button>
                </div>
              </div>
            ) : null}
          </form>
        ) : null}
      </div>
    </div>
  );
}
