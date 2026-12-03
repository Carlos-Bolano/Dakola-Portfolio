import "server-only";
import { redirect } from "next/navigation";
import { getArtistSession, STUDIO_LOGIN_PATH } from "./auth";

/**
 * First line of every studio Server Action: a Server Action is a public
 * endpoint whatever page calls it, so anyone but the signed-in artist is sent
 * to the login before any work happens. The artist's session client then
 * writes, so RLS is the second lock.
 */
export async function requireArtistAction() {
  const artist = await getArtistSession();
  if (!artist) redirect(STUDIO_LOGIN_PATH);
  return artist;
}

export const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
