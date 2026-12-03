import { createClient } from "@supabase/supabase-js";
import { listStorageFiles } from "./studio-admin";
import { localSupabase } from "./local-supabase";

/** Service-role access for collections, sketches, messages and settings in tests. */
function admin() {
  const { url, serviceRoleKey } = localSupabase();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// --- Collections --------------------------------------------------------------

export async function collectionByEnglishName(name: string) {
  const { data, error } = await admin()
    .from("collection_translations")
    .select("collection_id")
    .eq("locale", "en")
    .eq("name", name)
    .maybeSingle();
  if (error) throw error;
  return data ? { id: data.collection_id } : null;
}

export async function collectionRow(id: string) {
  const { data, error } = await admin()
    .from("collections")
    .select("id, room, published, display_order, cover_artwork_id")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function collectionTranslations(id: string) {
  const { data, error } = await admin()
    .from("collection_translations")
    .select("locale, name, slug, description")
    .eq("collection_id", id)
    .order("locale");
  if (error) throw error;
  return data;
}

/** A published collection placed after every existing one, with both names. */
export async function createThrowawayCollection(names: {
  en: string;
  es: string;
  slugEn: string;
  slugEs: string;
}): Promise<string> {
  const db = admin();
  const { data: last, error: orderError } = await db
    .from("collections")
    .select("display_order")
    .order("display_order", { ascending: false })
    .limit(1);
  if (orderError) throw orderError;
  const { data, error } = await db
    .from("collections")
    .insert({
      room: "sage",
      published: true,
      display_order: (last[0]?.display_order ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error) throw error;
  const translations = await db.from("collection_translations").insert([
    {
      collection_id: data.id,
      locale: "en",
      name: names.en,
      slug: names.slugEn,
      description: "",
    },
    {
      collection_id: data.id,
      locale: "es",
      name: names.es,
      slug: names.slugEs,
      description: "",
    },
  ]);
  if (translations.error) throw translations.error;
  return data.id;
}

export async function assignArtworkToCollection(
  artworkId: string,
  collectionId: string | null,
): Promise<void> {
  const { error } = await admin()
    .from("artworks")
    .update({ collection_id: collectionId })
    .eq("id", artworkId);
  if (error) throw error;
}

export async function purgeCollection(id: string): Promise<void> {
  // Artworks keep existing (collection_id is set null); translations cascade.
  await admin().from("collections").delete().eq("id", id);
}

// --- Sketchbook --------------------------------------------------------------

export async function sketchByEnglishCaption(caption: string) {
  const { data, error } = await admin()
    .from("sketch_translations")
    .select("sketch_id")
    .eq("locale", "en")
    .eq("caption", caption)
    .maybeSingle();
  if (error) throw error;
  return data ? { id: data.sketch_id } : null;
}

export async function sketchRow(id: string) {
  const { data, error } = await admin()
    .from("sketches")
    .select("id, ratio, room, tape, published, sort")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function sketchImageRows(id: string) {
  const { data, error } = await admin()
    .from("images")
    .select("kind, original_path, variants, width, height")
    .eq("sketch_id", id);
  if (error) throw error;
  return data;
}

/** Deletes a sketch (rows cascade) and every file stored for it. */
export async function purgeSketch(id: string): Promise<void> {
  const db = admin();
  await db.from("sketches").delete().eq("id", id);
  for (const bucket of ["originals", "media"] as const) {
    const files = await listStorageFiles(bucket, `sketches/${id}`);
    if (files.length > 0) await db.storage.from(bucket).remove(files);
  }
}

export function sketchFiles(id: string, bucket: "originals" | "media") {
  return listStorageFiles(bucket, `sketches/${id}`);
}

// --- Messages ----------------------------------------------------------------

export async function messageState(email: string) {
  const { data, error } = await admin()
    .from("messages")
    .select("id, read_at")
    .eq("email", email)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// --- Settings ----------------------------------------------------------------

const TRANSLATION_COLUMNS =
  "locale, tagline, site_title, site_description, contact_email";

export interface SettingsSnapshot {
  settings: {
    artist_name: string;
    instagram: string | null;
    default_locale: "en" | "es";
  };
  translations: {
    locale: "en" | "es";
    tagline: string;
    site_title: string;
    site_description: string;
    contact_email: string;
  }[];
}

export async function readSettings(): Promise<SettingsSnapshot> {
  const db = admin();
  const settings = await db
    .from("settings")
    .select("artist_name, instagram, default_locale")
    .single();
  if (settings.error) throw settings.error;
  const translations = await db
    .from("settings_translations")
    .select(TRANSLATION_COLUMNS)
    .order("locale");
  if (translations.error) throw translations.error;
  return {
    settings: settings.data,
    translations: translations.data as SettingsSnapshot["translations"],
  };
}

/** Puts back exactly what `readSettings` captured. */
export async function restoreSettings(
  snapshot: SettingsSnapshot,
): Promise<void> {
  const db = admin();
  const settings = await db
    .from("settings")
    .update(snapshot.settings)
    .eq("id", true);
  if (settings.error) throw settings.error;
  for (const { locale, ...fields } of snapshot.translations) {
    const result = await db
      .from("settings_translations")
      .update(fields)
      .eq("locale", locale);
    if (result.error) throw result.error;
  }
}

// --- Fresh database (no settings rows) -----------------------------------------

export interface SettingsRowsBackup {
  settings: Record<string, unknown>[];
  translations: Record<string, unknown>[];
}

/** Every column of both settings tables, so they can be put back exactly. */
export async function backupSettingsRows(): Promise<SettingsRowsBackup> {
  const db = admin();
  const settings = await db.from("settings").select("*");
  if (settings.error) throw settings.error;
  const translations = await db.from("settings_translations").select("*");
  if (translations.error) throw translations.error;
  return { settings: settings.data, translations: translations.data };
}

/** Empties both tables, like a production database that never ran seed.sql. */
export async function deleteSettingsRows(): Promise<void> {
  const db = admin();
  const translations = await db
    .from("settings_translations")
    .delete()
    .in("locale", ["en", "es"]);
  if (translations.error) throw translations.error;
  const settings = await db.from("settings").delete().eq("id", true);
  if (settings.error) throw settings.error;
}

export async function settingsRowCounts(): Promise<{
  settings: number;
  translations: number;
}> {
  const db = admin();
  const settings = await db
    .from("settings")
    .select("id", { count: "exact", head: true });
  const translations = await db
    .from("settings_translations")
    .select("locale", { count: "exact", head: true });
  if (settings.error) throw settings.error;
  if (translations.error) throw translations.error;
  return {
    settings: settings.count ?? 0,
    translations: translations.count ?? 0,
  };
}

/** Puts the backed-up rows back (whatever state the tables are in). */
export async function restoreSettingsRows(
  backup: SettingsRowsBackup,
): Promise<void> {
  const db = admin();
  const settings = await db
    .from("settings")
    .upsert(backup.settings as never, { onConflict: "id" });
  if (settings.error) throw settings.error;
  const translations = await db
    .from("settings_translations")
    .upsert(backup.translations as never, { onConflict: "locale" });
  if (translations.error) throw translations.error;
}
