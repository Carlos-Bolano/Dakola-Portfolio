import { type ComponentProps, type ReactNode, useId } from "react";
import { cx } from "./cx";
import styles from "./Fields.module.css";

/** `public` is underline-only on the site; `studio` is a hairline box. */
export type FieldVariant = "public" | "studio";

interface FieldShellProps {
  id: string;
  label: string;
  variant: FieldVariant;
  hint?: string;
  error?: string;
  className?: string;
  children: (describedBy: string | undefined) => ReactNode;
}

function FieldShell({
  id,
  label,
  variant,
  hint,
  error,
  className,
  children,
}: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cx(styles.field, styles[variant], className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children(describedBy)}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface CommonFieldProps {
  label: string;
  variant?: FieldVariant;
  hint?: string;
  error?: string;
}

export interface TextFieldProps
  extends CommonFieldProps, Omit<ComponentProps<"input">, "className"> {
  className?: string;
}

export function TextField({
  label,
  variant = "public",
  hint,
  error,
  className,
  id,
  ...rest
}: TextFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell
      id={fieldId}
      label={label}
      variant={variant}
      hint={hint}
      error={error}
      className={className}
    >
      {(describedBy) => (
        <input
          id={fieldId}
          className={styles.control}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface TextAreaProps
  extends CommonFieldProps, Omit<ComponentProps<"textarea">, "className"> {
  className?: string;
}

export function TextArea({
  label,
  variant = "public",
  hint,
  error,
  className,
  id,
  rows = 4,
  ...rest
}: TextAreaProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell
      id={fieldId}
      label={label}
      variant={variant}
      hint={hint}
      error={error}
      className={className}
    >
      {(describedBy) => (
        <textarea
          id={fieldId}
          rows={rows}
          className={cx(styles.control, styles.textarea)}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface SelectProps
  extends CommonFieldProps, Omit<ComponentProps<"select">, "className"> {
  className?: string;
}

export function Select({
  label,
  variant = "public",
  hint,
  error,
  className,
  id,
  children,
  ...rest
}: SelectProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell
      id={fieldId}
      label={label}
      variant={variant}
      hint={hint}
      error={error}
      className={className}
    >
      {(describedBy) => (
        <select
          id={fieldId}
          className={cx(styles.control, styles.select)}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          {...rest}
        >
          {children}
        </select>
      )}
    </FieldShell>
  );
}

export interface ToggleProps extends Omit<
  ComponentProps<"input">,
  "type" | "className" | "role"
> {
  label: string;
  className?: string;
}

/** Studio switch: a native checkbox with `role="switch"`, so it works in forms. */
export function Toggle({ label, className, ...rest }: ToggleProps) {
  return (
    <label className={cx(styles.toggle, className)}>
      <input
        type="checkbox"
        role="switch"
        className={styles.switch}
        {...rest}
      />
      <span className={styles.toggleLabel}>{label}</span>
    </label>
  );
}
