import { createHmac } from "node:crypto";

/**
 * Keyed hash of the anonymous session id: what `events.session_hash` stores.
 * The prefix keeps it unrelated to other values hashed with the same server
 * secret (for example the contact form's IP hash).
 */
export function hashSession(sessionId: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`analytics-session:${sessionId}`)
    .digest("hex");
}
