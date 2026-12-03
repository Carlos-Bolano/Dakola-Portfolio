import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/shared/supabase/database.types";
import { createServerSupabase } from "@/shared/supabase/server";
import { isArtist } from "../domain/artist-role";

export const STUDIO_LOGIN_PATH = "/studio/login";
export const STUDIO_HOME_PATH = "/studio";

export interface ArtistSession {
  readonly userId: string;
  readonly email: string | null;
  /** Client carrying the artist's session; RLS enforces the artist role. */
  readonly db: SupabaseClient<Database>;
}

/**
 * The signed-in artist, or null. The JWT is verified with `getClaims()` (never
 * `getSession()`, whose cookie data is not trustworthy on the server) and the
 * role comes from `app_metadata`, mirroring `private.is_artist()`.
 */
export const getArtistSession = cache(
  async (): Promise<ArtistSession | null> => {
    // Verifying a session is request-time work (it reads the clock): never
    // part of a prerender, including the runtime prerender used for prefetching.
    await connection();
    const db = await createServerSupabase();
    const { data, error } = await db.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims || !isArtist(claims)) return null;
    return {
      userId: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      db,
    };
  },
);

/** For layouts and pages (and every Server Action): sends everyone else to the login. */
export async function requireArtist(): Promise<ArtistSession> {
  const session = await getArtistSession();
  if (!session) redirect(STUDIO_LOGIN_PATH);
  return session;
}
