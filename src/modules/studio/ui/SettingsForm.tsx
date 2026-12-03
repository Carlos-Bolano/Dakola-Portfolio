"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Select, TextField } from "@/shared/design-system";
import { isLocale, type Locale } from "@/shared/i18n/locale";
import type {
  SettingsFormInput,
  SettingsLocaleFieldName,
} from "../domain/settings-form";
import type { StudioMessages } from "../messages";
import { saveSettingsAction } from "./settings-actions";
import styles from "./SettingsForm.module.css";

type T = StudioMessages["settings"];
type Errors = Partial<Record<string, string>>;

export interface SettingsFormProps {
  initial: SettingsFormInput;
  /** The artist's own sign-in address (read only), when known. */
  signInEmail: string | null;
  t: T;
}

function snapshot(form: SettingsFormInput) {
  return JSON.stringify(form);
}

export function SettingsForm({ initial, signInEmail, t }: SettingsFormProps) {
  const [form, setForm] = useState(initial);
  const [baseline, setBaseline] = useState(() => snapshot(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const bannerRef = useRef<HTMLDivElement>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => () => clearTimeout(savedTimer.current), []);
  useEffect(() => {
    if (banner) bannerRef.current?.focus();
  }, [banner]);

  const dirty = snapshot(form) !== baseline;

  function setLocaleField(
    locale: Locale,
    name: SettingsLocaleFieldName,
    value: string,
  ) {
    setForm((c) => ({ ...c, [locale]: { ...c[locale], [name]: value } }));
  }

  function errorText(path: string): string | undefined {
    const code = errors[path];
    if (!code) return undefined;
    if (code === "required") return t.errors.required;
    if (code === "tooLong") return t.errors.tooLong;
    if (path === "instagram") return t.errors.instagram;
    if (path.endsWith("contactEmail")) return t.errors.email;
    return t.errors.invalid;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveSettingsAction(form);
        if (!result.ok) {
          if (result.kind === "invalid") {
            setErrors(result.errors as Errors);
            setBanner(t.errors.fixBelow);
          } else {
            setBanner(t.errors.saveFailed);
          }
          return;
        }
        setErrors({});
        setBaseline(snapshot(form));
        setSaved(true);
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setSaved(false), 2400);
      } catch {
        setBanner(t.errors.saveFailed);
      }
    });
  }

  /** A per-language field, labelled "Tagline · EN" like the design. */
  function localeField(
    locale: Locale,
    name: SettingsLocaleFieldName,
    label: string,
    extra: { type?: string; autoComplete?: string } = {},
  ) {
    return (
      <TextField
        key={`${locale}.${name}`}
        variant="studio"
        label={`${label} · ${locale.toUpperCase()}`}
        value={form[locale][name]}
        error={errorText(`${locale}.${name}`)}
        onChange={(event) => setLocaleField(locale, name, event.target.value)}
        {...extra}
      />
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      noValidate
      data-testid="settings-form"
    >
      <h1 className={styles.title}>{t.title}</h1>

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

      <section className={styles.section} aria-labelledby="settings-profile">
        <h2 id="settings-profile" className={styles.sectionTitle}>
          {t.profile}
        </h2>
        <div className={styles.fields}>
          <TextField
            variant="studio"
            label={t.name}
            value={form.artistName}
            error={errorText("artistName")}
            onChange={(event) =>
              setForm((c) => ({ ...c, artistName: event.target.value }))
            }
          />
          {localeField("en", "tagline", t.tagline)}
          {localeField("es", "tagline", t.tagline)}
          <TextField
            variant="studio"
            label={t.instagram}
            hint={t.instagramHint}
            value={form.instagram}
            error={errorText("instagram")}
            spellCheck={false}
            autoCapitalize="none"
            onChange={(event) =>
              setForm((c) => ({ ...c, instagram: event.target.value }))
            }
          />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="settings-contact">
        <h2 id="settings-contact" className={styles.sectionTitle}>
          {t.contact}
        </h2>
        <div className={styles.fields}>
          <TextField
            variant="studio"
            label={t.signInEmail}
            hint={t.signInEmailNote}
            value={signInEmail ?? ""}
            readOnly
          />
          {localeField("en", "contactEmail", t.contactEmail, {
            type: "email",
            autoComplete: "off",
          })}
          {localeField("es", "contactEmail", t.contactEmail, {
            type: "email",
            autoComplete: "off",
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="settings-website">
        <h2 id="settings-website" className={styles.sectionTitle}>
          {t.website}
        </h2>
        <div className={styles.fields}>
          {localeField("en", "siteTitle", t.siteTitle)}
          {localeField("es", "siteTitle", t.siteTitle)}
          {localeField("en", "siteDescription", t.siteDescription)}
          {localeField("es", "siteDescription", t.siteDescription)}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="settings-language">
        <h2 id="settings-language" className={styles.sectionTitle}>
          {t.language}
        </h2>
        <Select
          variant="studio"
          className={styles.select}
          label={t.defaultLanguage}
          value={form.defaultLocale}
          error={errorText("defaultLocale")}
          onChange={(event) => {
            const value = event.target.value;
            if (isLocale(value)) {
              setForm((c) => ({ ...c, defaultLocale: value }));
            }
          }}
        >
          <option value="en">{t.english}</option>
          <option value="es">{t.spanish}</option>
        </Select>
        <p className={styles.note}>{t.languageNote}</p>
      </section>

      <div className={styles.actions}>
        <button type="submit" className={styles.save} disabled={pending}>
          {pending ? t.saving : t.save}
        </button>
        <span role="status" className={styles.status}>
          {saved ? (
            <span className={styles.saved}>✓ {t.saved}</span>
          ) : dirty ? (
            <span className={styles.unsaved}>{t.unsaved}</span>
          ) : null}
        </span>
      </div>
    </form>
  );
}
