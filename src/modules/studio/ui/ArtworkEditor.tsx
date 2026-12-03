"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Select, TextArea, TextField, Toggle } from "@/shared/design-system";
import { cx } from "@/shared/design-system/primitives/cx";
import { isArtworkLocaleComplete } from "@/modules/artworks/domain/completeness";
import { LOCALES, type Locale } from "@/shared/i18n/locale";
import type {
  ArtworkFormInput,
  LocaleFieldName,
  LocaleFields,
} from "../domain/artwork-form";
import { completenessLabel } from "../domain/artwork-list";
import { slugsAfterSave, type EditorImage } from "../domain/editor-model";
import type { PublishRequirement } from "../domain/publish-readiness";
import { slugify } from "../domain/slugify";
import { fill, type StudioMessages } from "../messages";
import { saveArtworkAction } from "./editor-actions";
import { PicturesSection } from "./PicturesSection";
import styles from "./ArtworkEditor.module.css";

type EditorMessages = StudioMessages["editor"];

export interface ArtworkEditorProps {
  /** Null for a new artwork: the first save creates it. */
  artworkId: string | null;
  initialForm: ArtworkFormInput;
  initialImages: EditorImage[];
  suggestedPlateNo: number;
  collections: readonly { id: string; name: string }[];
  t: EditorMessages;
  statusLabels: { draft: string; published: string };
}

/** Text fields in the order of the design's "Words" section. */
const WORD_FIELDS: readonly {
  name: Extract<
    LocaleFieldName,
    "title" | "slug" | "description" | "story" | "inspiration" | "artistNote"
  >;
  multiline: boolean;
}[] = [
  { name: "title", multiline: false },
  { name: "slug", multiline: false },
  { name: "description", multiline: true },
  { name: "story", multiline: true },
  { name: "inspiration", multiline: true },
  { name: "artistNote", multiline: true },
];

/** Slugs the server makes for a title-less draft: they still follow the title. */
const PLACEHOLDER_SLUG = /^draft-[a-z0-9]{6}$/;

type Errors = Partial<Record<string, string>>;

type Banner =
  | { kind: "missing"; items: PublishRequirement[] }
  | { kind: "error"; text: string };

function textsPayload(images: readonly EditorImage[]) {
  return images
    .filter((image) => image.kind !== "main")
    .map((image) => ({ id: image.id, ...image.texts }));
}

function snapshot(form: ArtworkFormInput, images: readonly EditorImage[]) {
  return JSON.stringify({ form, texts: textsPayload(images) });
}

export function ArtworkEditor({
  artworkId,
  initialForm,
  initialImages,
  suggestedPlateNo,
  collections,
  t,
  statusLabels,
}: ArtworkEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [images, setImages] = useState(initialImages);
  const [active, setActive] = useState<Locale>("en");
  const [savedStatus, setSavedStatus] = useState(initialForm.status);
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [saved, setSaved] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  // A slug follows the title only while the artist has not touched it, and
  // never for a saved artwork (its address must not move on its own).
  const [touched, setTouched] = useState<Record<Locale, boolean>>(() => {
    const isTouched = (slug: string) =>
      artworkId !== null && slug !== "" && !PLACEHOLDER_SLUG.test(slug);
    return {
      en: isTouched(initialForm.en.slug),
      es: isTouched(initialForm.es.slug),
    };
  });

  const [baseline, setBaseline] = useState(() =>
    snapshot(initialForm, initialImages),
  );
  const dirty = snapshot(form, images) !== baseline;
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  });

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  useEffect(() => {
    if (banner) bannerRef.current?.focus();
  }, [banner]);

  function setLocaleField(
    locale: Locale,
    name: LocaleFieldName,
    value: string,
  ) {
    setForm((current) => {
      const next: LocaleFields = {
        ...current[locale],
        [name]: value,
        ...(name === "title" && !touched[locale] && { slug: slugify(value) }),
      };
      return { ...current, [locale]: next };
    });
    if (name === "slug") setTouched((c) => ({ ...c, [locale]: true }));
  }

  function setShared(shared: boolean) {
    setForm((current) => ({
      ...current,
      sharedSlug: shared,
      es: shared
        ? current.es
        : {
            ...current.es,
            // Un-sharing suggests its own slug unless Spanish already has one.
            slug:
              current.es.slug === current.en.slug || !touched.es
                ? slugify(current.es.title) || current.es.slug
                : current.es.slug,
          },
    }));
  }

  function setImageText(
    id: string,
    locale: Locale,
    field: "caption" | "alt",
    value: string,
  ) {
    setImages((current) =>
      current.map((image) =>
        image.id === id
          ? {
              ...image,
              texts: {
                ...image.texts,
                [locale]: { ...image.texts[locale], [field]: value },
              },
            }
          : image,
      ),
    );
  }

  const complete = {
    en: isArtworkLocaleComplete(form.en),
    es: isArtworkLocaleComplete(form.es),
  };
  const title = form.en.title || form.es.title || t.newTitle;
  const draftWord = t.words.draftWord;

  function errorText(key: string): string | undefined {
    const code = errors[key];
    if (!code) return undefined;
    if (key === "year") return t.errors.yearInvalid;
    if (key === "plateNo") {
      return code === "taken" ? t.errors.plateTaken : t.errors.plateInvalid;
    }
    if (key.endsWith(".slug")) {
      if (code === "taken") return t.errors.slugTaken;
      if (code === "slugFormat") return t.errors.slugFormat;
    }
    return code === "tooLong" ? t.errors.tooLong : t.errors.invalid;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setBanner(null);
    setErrors({});
    setSaved(false);
    clearTimeout(savedTimer.current);
    startTransition(async () => {
      let result;
      try {
        result = await saveArtworkAction(artworkId, form, textsPayload(images));
      } catch {
        setBanner({ kind: "error", text: t.errors.saveFailed });
        return;
      }

      if (result.ok) {
        const slugs = slugsAfterSave(form, result.slugs);
        const next: ArtworkFormInput = {
          ...form,
          status: result.status,
          en: { ...form.en, slug: slugs.en },
          es: { ...form.es, slug: slugs.es },
        };
        setForm(next);
        setSavedStatus(result.status);
        setBaseline(snapshot(next, images));
        setSaved(true);
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setSaved(false), 2400);
        if (result.created) router.replace(`/studio/artworks/${result.id}`);
        return;
      }

      switch (result.kind) {
        case "incomplete":
          // Nothing was saved: the control goes back to what is stored.
          setForm((current) => ({ ...current, status: savedStatus }));
          setBanner({ kind: "missing", items: result.missing });
          break;
        case "invalid": {
          setErrors(result.errors as Errors);
          const keys = Object.keys(result.errors);
          const inActive = keys.some((k) => k.startsWith(`${active}.`));
          const other = LOCALES.find((l) =>
            keys.some((k) => k.startsWith(`${l}.`)),
          );
          if (!inActive && other) setActive(other);
          setBanner({
            kind: "error",
            text:
              result.errors.form === "taken"
                ? t.errors.formTaken
                : t.errors.fixBelow,
          });
          break;
        }
        default:
          setBanner({ kind: "error", text: t.errors.saveFailed });
      }
    });
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = active === "en" ? "es" : "en";
    setActive(next);
    document.getElementById(`editor-tab-${next}`)?.focus();
  }

  const slugShared = form.sharedSlug && active === "es";

  return (
    <form onSubmit={submit} noValidate data-testid="artwork-editor">
      <div className={styles.head}>
        <div>
          <Link href="/studio/artworks" className={styles.back}>
            {t.back}
          </Link>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.trStatus}>
            {completenessLabel(complete, draftWord)}
          </p>
        </div>
        <div className={styles.actions}>
          <span role="status" className={styles.status}>
            {saved ? <span className={styles.saved}>✓ {t.saved}</span> : null}
            {!saved && dirty ? (
              <span className={styles.unsaved}>{t.unsaved}</span>
            ) : null}
          </span>
          <div
            role="radiogroup"
            aria-label={t.statusGroup}
            className={styles.segment}
          >
            {(["draft", "published"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={form.status === status}
                className={styles.segmentButton}
                onClick={() => setForm((c) => ({ ...c, status }))}
              >
                {statusLabels[status]}
              </button>
            ))}
          </div>
          <button type="submit" className={styles.save} disabled={pending}>
            {pending ? t.saving : t.save}
          </button>
        </div>
      </div>

      {banner ? (
        <div
          ref={bannerRef}
          role="alert"
          tabIndex={-1}
          className={styles.banner}
          data-testid="editor-banner"
        >
          {banner.kind === "missing" ? (
            <>
              <p>{t.publish.intro}</p>
              <ul>
                {banner.items.map((item) => (
                  <li key={item}>{t.publish[item]}</li>
                ))}
              </ul>
              <p>{t.publish.outro}</p>
            </>
          ) : (
            <p>{banner.text}</p>
          )}
        </div>
      ) : null}

      <div className={styles.grid}>
        <section className={styles.words} aria-labelledby="editor-words">
          <div>
            <h2 id="editor-words" className={styles.h2}>
              {t.words.title}
            </h2>
            <p className={styles.lead}>{t.words.note}</p>
          </div>
          <div role="tablist" aria-label={t.words.tabs} className={styles.tabs}>
            {LOCALES.map((locale) => (
              <button
                key={locale}
                id={`editor-tab-${locale}`}
                type="button"
                role="tab"
                aria-selected={active === locale}
                aria-controls="editor-panel"
                tabIndex={active === locale ? 0 : -1}
                className={styles.tab}
                onClick={() => setActive(locale)}
                onKeyDown={onTabKey}
              >
                {locale.toUpperCase()}
                {complete[locale] ? " ✓" : ` · ${draftWord}`}
              </button>
            ))}
          </div>
          <div
            id="editor-panel"
            role="tabpanel"
            aria-labelledby={`editor-tab-${active}`}
            className={styles.panel}
          >
            {WORD_FIELDS.map(({ name, multiline }) => {
              const label = `${t.fields[name]} · ${active.toUpperCase()}`;
              const placeholder =
                name === "title"
                  ? undefined
                  : t.placeholders[active][
                      name as keyof (typeof t.placeholders)["en"]
                    ];
              const value =
                name === "slug" && slugShared
                  ? form.en.slug
                  : form[active][name];
              const error = errorText(`${active}.${name}`);
              return multiline ? (
                <TextArea
                  key={name}
                  variant="studio"
                  label={label}
                  rows={3}
                  value={value}
                  placeholder={placeholder}
                  error={error}
                  onChange={(event) =>
                    setLocaleField(active, name, event.target.value)
                  }
                />
              ) : (
                <TextField
                  key={name}
                  variant="studio"
                  label={label}
                  value={value}
                  placeholder={placeholder}
                  error={error}
                  readOnly={name === "slug" && slugShared}
                  spellCheck={name === "slug" ? false : undefined}
                  autoCapitalize={name === "slug" ? "none" : undefined}
                  onChange={(event) =>
                    setLocaleField(active, name, event.target.value)
                  }
                />
              );
            })}
            <TextField
              variant="studio"
              label={`${t.fields.alt} · ${active.toUpperCase()}`}
              value={form[active].alt}
              placeholder={t.placeholders[active].alt}
              error={errorText(`${active}.alt`)}
              onChange={(event) =>
                setLocaleField(active, "alt", event.target.value)
              }
            />
          </div>
          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={form.sharedSlug}
              onChange={(event) => setShared(event.target.checked)}
            />
            <span>{t.words.sharedSlug}</span>
          </label>
          {!complete.es ? (
            <p className={styles.note}>{t.words.esMissing}</p>
          ) : null}
        </section>

        <div className={styles.right}>
          <section className={styles.section} aria-labelledby="editor-facts">
            <h2 id="editor-facts" className={styles.sectionTitle}>
              {t.facts.title}
            </h2>
            <div className={styles.factsGrid}>
              <TextField
                variant="studio"
                label={t.facts.plateNo}
                inputMode="numeric"
                value={form.plateNo}
                hint={fill(t.facts.plateHint, {
                  n: String(suggestedPlateNo),
                })}
                error={errorText("plateNo")}
                onChange={(event) =>
                  setForm((c) => ({ ...c, plateNo: event.target.value }))
                }
              />
              <TextField
                variant="studio"
                label={t.facts.year}
                inputMode="numeric"
                value={form.year}
                error={errorText("year")}
                onChange={(event) =>
                  setForm((c) => ({ ...c, year: event.target.value }))
                }
              />
              <Select
                variant="studio"
                className={styles.collectionSelect}
                label={t.facts.collection}
                value={form.collectionId}
                onChange={(event) =>
                  setForm((c) => ({ ...c, collectionId: event.target.value }))
                }
              >
                <option value="">{t.facts.noCollection}</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </Select>
              {(["category", "medium", "tools"] as const).map((name) => (
                <TextField
                  key={name}
                  variant="studio"
                  label={`${t.facts[name]} · ${active.toUpperCase()}`}
                  value={form[active][name]}
                  error={errorText(`${active}.${name}`)}
                  onChange={(event) =>
                    setLocaleField(active, name, event.target.value)
                  }
                />
              ))}
              <TextField
                variant="studio"
                label={t.facts.dimensions}
                value={form.dimensions}
                error={errorText("dimensions")}
                onChange={(event) =>
                  setForm((c) => ({ ...c, dimensions: event.target.value }))
                }
              />
            </div>
          </section>

          <PicturesSection
            artworkId={artworkId}
            images={images}
            onImages={setImages}
            onText={setImageText}
            locale={active}
            t={t.pictures}
          />

          <section className={styles.section} aria-labelledby="editor-toggles">
            <h2 id="editor-toggles" className={styles.sectionTitle}>
              {t.toggles.title}
            </h2>
            <div className={cx(styles.toggles)}>
              {(
                [
                  ["showProcess", t.toggles.process],
                  ["showInspiration", t.toggles.inspiration],
                  ["showArtistNote", t.toggles.note],
                  ["downloadsEnabled", t.toggles.downloads],
                ] as const
              ).map(([key, label]) => (
                <Toggle
                  key={key}
                  className={styles.toggleRow}
                  label={label}
                  checked={form[key]}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, [key]: event.target.checked }))
                  }
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
