import { isProjectType, type ProjectType } from "./project-types";

/** Same bounds as the `messages` table constraints. */
export const MESSAGE_LIMITS = {
  name: 200,
  email: 320,
  message: 5000,
} as const;

export interface ContactInput {
  readonly name: string;
  readonly email: string;
  readonly projectType: string;
  readonly message: string;
}

export interface ValidContact {
  readonly name: string;
  readonly email: string;
  readonly projectType: ProjectType;
  readonly message: string;
}

export type ContactField = keyof ContactInput;
export type ContactErrorCode = "required" | "invalid" | "too-long";
export type ContactErrors = Partial<Record<ContactField, ContactErrorCode>>;

export type ContactValidation =
  | { readonly ok: true; readonly value: ValidContact }
  | { readonly ok: false; readonly errors: ContactErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactInput(input: ContactInput): ContactValidation {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  const errors: ContactErrors = {};

  if (name === "") errors.name = "required";
  else if (name.length > MESSAGE_LIMITS.name) errors.name = "too-long";

  if (email === "") errors.email = "required";
  else if (email.length > MESSAGE_LIMITS.email) errors.email = "too-long";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "invalid";

  if (!isProjectType(input.projectType)) errors.projectType = "invalid";

  if (message === "") errors.message = "required";
  else if (message.length > MESSAGE_LIMITS.message) errors.message = "too-long";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      email,
      projectType: input.projectType as ProjectType,
      message,
    },
  };
}
