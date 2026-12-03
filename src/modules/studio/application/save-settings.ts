import {
  validateSettingsForm,
  type SettingsErrors,
} from "../domain/settings-form";
import type { SettingsStore } from "./admin-ports";

export type SaveSettingsResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly kind: "invalid";
      readonly errors: SettingsErrors;
    };

/** Validates the settings form and stores it; nothing is written when it is invalid. */
export async function saveSettings(
  store: SettingsStore,
  form: unknown,
): Promise<SaveSettingsResult> {
  const parsed = validateSettingsForm(form);
  if (!parsed.ok) return { ok: false, kind: "invalid", errors: parsed.errors };
  await store.save(parsed.value);
  return { ok: true };
}
