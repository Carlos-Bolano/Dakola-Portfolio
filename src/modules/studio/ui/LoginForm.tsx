"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";
import styles from "./Login.module.css";

export interface LoginFormLabels {
  readonly email: string;
  readonly password: string;
  readonly submit: string;
  readonly submitting: string;
  readonly error: string;
}

const INITIAL: LoginState = { failed: false, email: "" };

export function LoginForm({ labels }: { labels: LoginFormLabels }) {
  const [state, action, pending] = useActionState(signIn, INITIAL);
  return (
    <form action={action} className={styles.form} noValidate>
      <label className={styles.field}>
        {labels.email}
        <input
          className={styles.input}
          type="email"
          name="email"
          autoComplete="username"
          defaultValue={state.email}
          required
        />
      </label>
      <label className={styles.field}>
        {labels.password}
        <input
          className={styles.input}
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      {state.failed ? (
        <p role="alert" className={styles.error}>
          {labels.error}
        </p>
      ) : null}
      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
