import { createSupabaseSettingsRepository } from "@/modules/settings/infrastructure/supabase-settings-repository";
import { toSettingsForm } from "../domain/settings-admin-model";
import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { SettingsForm } from "./SettingsForm";

/** Settings: profile, contact, website details and the site language. */
export async function SettingsView() {
  const { db, email } = await requireArtist();
  const t = getStudioMessages(await getStudioLocale()).settings;
  const record = await createSupabaseSettingsRepository(db).get();
  return (
    <SettingsForm initial={toSettingsForm(record)} signInEmail={email} t={t} />
  );
}
