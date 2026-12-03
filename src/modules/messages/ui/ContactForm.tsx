"use client";

import { useActionState, useEffect, useRef, type FormEvent } from "react";
import { Button, Select, TextArea, TextField } from "@/shared/design-system";
import type { Locale } from "@/shared/i18n/locale";
import { PROJECT_TYPES } from "../domain/project-types";
import { firstInvalidField, INITIAL_CONTACT_STATE } from "./contact-form-state";
import styles from "./ContactForm.module.css";
import { sendContactMessage } from "./send-message-action";

export interface ContactFormCopy {
  label: string;
  name: string;
  email: string;
  projectType: string;
  message: string;
  send: string;
  sending: string;
  sent: string;
  honeypot: string;
  projectTypes: Record<(typeof PROJECT_TYPES)[number], string>;
}

const FIELD_IDS = {
  name: "contact-name",
  email: "contact-email",
  projectType: "contact-project-type",
  message: "contact-message",
} as const;

/**
 * The contact form. It is a plain `<form>` posting to a Server Action, so it
 * works before hydration and without JavaScript; with JavaScript it adds
 * inline confirmation, a focus move to the first invalid field, and the
 * time-to-fill signal used against bots.
 */
export function ContactForm({
  locale,
  copy,
}: {
  locale: Locale;
  copy: ContactFormCopy;
}) {
  const [state, formAction, pending] = useActionState(
    sendContactMessage,
    INITIAL_CONTACT_STATE,
  );
  const shownAt = useRef<number | null>(null);
  const invalid = firstInvalidField(state.errors);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  // Move focus to the first invalid field after each failed submit.
  useEffect(() => {
    if (state.status !== "error") return;
    const field = firstInvalidField(state.errors);
    if (field) document.getElementById(FIELD_IDS[field])?.focus();
  }, [state]);

  // Stamp how long the form was open, right before it is sent. Without
  // JavaScript the field stays empty and the server skips the speed check.
  function stampFillTime(event: FormEvent<HTMLFormElement>) {
    const field = event.currentTarget.elements.namedItem("fillMs");
    if (field instanceof HTMLInputElement && shownAt.current !== null) {
      field.value = String(Math.round(performance.now() - shownAt.current));
    }
  }

  return (
    <form
      action={formAction}
      onSubmit={stampFillTime}
      noValidate
      aria-label={copy.label}
      className={styles.form}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="fillMs" defaultValue="" />

      <TextField
        id={FIELD_IDS.name}
        name="name"
        label={copy.name}
        autoComplete="name"
        aria-required="true"
        defaultValue={state.values.name}
        error={state.errors.name}
        autoFocus={invalid === "name"}
      />
      <TextField
        id={FIELD_IDS.email}
        name="email"
        type="email"
        label={copy.email}
        autoComplete="email"
        aria-required="true"
        defaultValue={state.values.email}
        error={state.errors.email}
        autoFocus={invalid === "email"}
      />
      <Select
        id={FIELD_IDS.projectType}
        name="projectType"
        label={copy.projectType}
        defaultValue={state.values.projectType}
        error={state.errors.projectType}
        autoFocus={invalid === "projectType"}
      >
        {PROJECT_TYPES.map((type) => (
          <option key={type} value={type}>
            {copy.projectTypes[type]}
          </option>
        ))}
      </Select>
      <TextArea
        id={FIELD_IDS.message}
        name="message"
        rows={5}
        label={copy.message}
        aria-required="true"
        defaultValue={state.values.message}
        error={state.errors.message}
        autoFocus={invalid === "message"}
      />

      {/* Honeypot: invisible to people and screen readers, tempting to bots. */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          {copy.honeypot}
          <input type="text" name="hp_url" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.actions}>
        <Button type="submit" className={styles.submit} disabled={pending}>
          {pending ? copy.sending : copy.send}
        </Button>
        <p role="status" className={styles.status}>
          {state.status === "sent" ? (
            <span key={state.attempt} className={styles.sent}>
              {copy.sent}
            </span>
          ) : null}
        </p>
      </div>
      {state.formError ? (
        <p role="alert" className={styles.formError}>
          {state.formError}
        </p>
      ) : null}
    </form>
  );
}
