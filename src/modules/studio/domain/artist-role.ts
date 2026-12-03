/**
 * True when the claims (or user) carry `app_metadata.role = 'artist'`.
 * Mirrors `private.is_artist()` in the database. `user_metadata` is editable by
 * the user and is never consulted.
 */
export function isArtist(subject: unknown): boolean {
  if (typeof subject !== "object" || subject === null) return false;
  const appMetadata = (subject as { app_metadata?: unknown }).app_metadata;
  if (typeof appMetadata !== "object" || appMetadata === null) return false;
  return (appMetadata as { role?: unknown }).role === "artist";
}
