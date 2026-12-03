"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { isLocale } from "@/shared/i18n/locale";
import { createServerSupabase } from "@/shared/supabase/server";
import { isArtist } from "../domain/artist-role";
import { STUDIO_LOCALE_COOKIE } from "../domain/studio-locale";
import { deleteArtworkWithFiles } from "../infrastructure/supabase-studio-artwork-repository";
import {
  getArtistSession,
  STUDIO_HOME_PATH,
  STUDIO_LOGIN_PATH,
} from "../server/auth";

export interface LoginState {
  readonly failed: boolean;
  /** Kept so the artist does not retype it after a failed attempt. */
  readonly email: string;
}

/** Sign in with email and password. Only the artist gets past this. */
export async function signIn(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const failed = { failed: true, email } as const;
  if (email === "" || password === "") return failed;

  const db = await createServerSupabase();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return failed;
  if (!isArtist(data.user)) {
    // A valid account that is not the artist: same calm message, no session.
    await db.auth.signOut();
    return failed;
  }
  redirect(STUDIO_HOME_PATH);
}

export async function signOut(): Promise<void> {
  const db = await createServerSupabase();
  // Only this browser: signing out here must not end the artist's other sessions.
  await db.auth.signOut({ scope: "local" });
  redirect(STUDIO_LOGIN_PATH);
}

/**
 * Remembers the studio language. It is a personal UI preference (not data), so
 * it needs no artist check and works on the login page too.
 */
export async function setStudioLocale(formData: FormData): Promise<void> {
  const locale = formData.get("locale");
  if (!isLocale(locale)) return;
  (await cookies()).set(STUDIO_LOCALE_COOKIE, locale, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    path: "/studio",
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface DeleteResult {
  readonly ok: boolean;
}

/** Deletes one artwork and its files, then refreshes the public site. */
export async function deleteArtwork(artworkId: string): Promise<DeleteResult> {
  const artist = await getArtistSession();
  if (!artist) redirect(STUDIO_LOGIN_PATH);
  if (!UUID.test(artworkId)) return { ok: false };

  let deleted = false;
  try {
    deleted = await deleteArtworkWithFiles(artist.db, artworkId);
  } catch {
    return { ok: false };
  }
  if (!deleted) return { ok: false };

  // Public pages read these tags; expire them so the site updates at once.
  updateTag("artworks");
  updateTag("collections");
  revalidatePath("/studio/artworks");
  return { ok: true };
}
