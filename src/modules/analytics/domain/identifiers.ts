import type { DownloadKind } from "@/modules/artworks/domain/artwork";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Session ids are random v4 uuids in lower case (what `crypto.randomUUID()` makes). */
const SESSION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Name of the anonymous session cookie (httpOnly, random, no personal data). */
export const SESSION_COOKIE = "dk_sid";

/** The cookie only has to outlive the one-view-per-day window; thirty days is plenty. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isSessionId(value: unknown): value is string {
  return typeof value === "string" && SESSION_ID.test(value);
}

const DOWNLOAD_KINDS: readonly DownloadKind[] = ["phone", "desktop", "print"];

/** The three wallpaper/print kinds. Anything else (including "original") is not a download. */
export function parseDownloadKind(value: unknown): DownloadKind | null {
  return DOWNLOAD_KINDS.find((kind) => kind === value) ?? null;
}
