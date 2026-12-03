"use server";

import { revalidatePath, updateTag } from "next/cache";
import { saveSettings } from "../application/save-settings";
import type { SettingsErrors } from "../domain/settings-form";
import { createSupabaseSettingsStore } from "../infrastructure/supabase-settings-store";
import { requireArtistAction } from "../server/action-guard";

export type SaveSettingsActionResult =
  | { ok: true }
  | { ok: false; kind: "invalid"; errors: SettingsErrors }
  | { ok: false; kind: "failed" };

/** Saves the settings form, then refreshes About, Contact and the footer. */
export async function saveSettingsAction(
  form: unknown,
): Promise<SaveSettingsActionResult> {
  const artist = await requireArtistAction();
  try {
    const result = await saveSettings(
      createSupabaseSettingsStore(artist.db),
      form,
    );
    if (!result.ok) return result;
    // Pages (About, Contact, footer, site title) read the `settings` tag.
    updateTag("settings");
    revalidatePath("/studio/settings");
    return { ok: true };
  } catch {
    return { ok: false, kind: "failed" };
  }
}
