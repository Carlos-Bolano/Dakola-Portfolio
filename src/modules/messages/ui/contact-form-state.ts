import type { ContactField } from "../domain/validation";

export const CONTACT_FIELD_ORDER = [
  "name",
  "email",
  "projectType",
  "message",
] as const satisfies readonly ContactField[];

export interface ContactFormValues {
  name: string;
  email: string;
  projectType: string;
  message: string;
}

export interface ContactFormState {
  status: "idle" | "sent" | "error";
  /** Localized, per field. */
  errors: Partial<Record<ContactField, string>>;
  /** Localized problem that is not about one field (too fast, rate limit, failure). */
  formError: string | null;
  /** Echoed back so a failed submit does not wipe what the visitor typed. */
  values: ContactFormValues;
  /** Increments on every submit so each result is a fresh state. */
  attempt: number;
}

export const INITIAL_CONTACT_STATE: ContactFormState = {
  status: "idle",
  errors: {},
  formError: null,
  values: { name: "", email: "", projectType: "editorial", message: "" },
  attempt: 0,
};

export function firstInvalidField(
  errors: ContactFormState["errors"],
): ContactField | null {
  return CONTACT_FIELD_ORDER.find((field) => errors[field]) ?? null;
}
