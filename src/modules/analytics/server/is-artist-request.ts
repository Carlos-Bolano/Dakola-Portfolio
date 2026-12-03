import "server-only";
import { cookies } from "next/headers";
import { getArtistSession } from "@/modules/studio/server/auth";

/**
 * True when this request carries the signed-in artist's session, so her own
 * visits and test downloads stay out of the numbers. Visitors have no
 * Supabase session cookie, so the common case costs nothing.
 */
export async function isArtistRequest(): Promise<boolean> {
  const store = await cookies();
  const hasSessionCookie = store
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("auth-token"));
  if (!hasSessionCookie) return false;
  try {
    return (await getArtistSession()) !== null;
  } catch {
    return false;
  }
}
