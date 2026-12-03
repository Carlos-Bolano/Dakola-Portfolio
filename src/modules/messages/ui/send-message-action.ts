"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locale";
import { composeContactMessages } from "../composition";
import { parseFillMs } from "../domain/spam";
import { clientIpFrom } from "../infrastructure/ip-hash";
import type { ContactField, ContactErrorCode } from "../domain/validation";
import type { ContactFormState, ContactFormValues } from "./contact-form-state";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

const ERROR_KEYS = {
  name: {
    required: "nameRequired",
    invalid: "nameRequired",
    "too-long": "nameTooLong",
  },
  email: {
    required: "emailRequired",
    invalid: "emailInvalid",
    "too-long": "emailTooLong",
  },
  projectType: {
    required: "projectTypeInvalid",
    invalid: "projectTypeInvalid",
    "too-long": "projectTypeInvalid",
  },
  message: {
    required: "messageRequired",
    invalid: "messageRequired",
    "too-long": "messageTooLong",
  },
} as const satisfies Record<ContactField, Record<ContactErrorCode, string>>;

/**
 * Server Action behind the contact form. Works without JavaScript (plain form
 * POST) and with it (`useActionState`). Returns localized, typed state.
 */
export async function sendContactMessage(
  previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const rawLocale = text(formData, "locale");
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = await getTranslations({ locale, namespace: "Contact.errors" });

  const values: ContactFormValues = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    projectType: text(formData, "projectType"),
    message: text(formData, "message"),
  };
  const attempt = previous.attempt + 1;
  const failure = (
    formError: string,
    errors: ContactFormState["errors"] = {},
  ): ContactFormState => ({
    status: "error",
    errors,
    formError,
    values,
    attempt,
  });

  try {
    const { sendContactMessage: send, hashIp } = composeContactMessages();
    const ip = clientIpFrom(await headers());
    const result = await send({
      ...values,
      locale,
      honeypot: text(formData, "hp_url"),
      fillMs: parseFillMs(text(formData, "fillMs")),
      ipHash: ip ? hashIp(ip) : null,
    });

    switch (result.status) {
      case "sent":
        return {
          status: "sent",
          errors: {},
          formError: null,
          values: { ...previous.values, name: "", email: "", message: "" },
          attempt,
        };
      case "invalid": {
        const errors: ContactFormState["errors"] = {};
        for (const [field, code] of Object.entries(result.errors) as [
          ContactField,
          ContactErrorCode,
        ][]) {
          errors[field] = t(ERROR_KEYS[field][code]);
        }
        return { status: "error", errors, formError: null, values, attempt };
      }
      case "too-fast":
        return failure(t("tooFast"));
      case "rate-limited":
        return failure(t("rateLimited"));
    }
  } catch (error) {
    console.error(
      "[contact] send failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return failure(t("failed"));
  }
}
