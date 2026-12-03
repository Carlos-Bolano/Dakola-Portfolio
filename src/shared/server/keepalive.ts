import { timingSafeEqual } from "node:crypto";

/**
 * `Authorization: Bearer ${CRON_SECRET}`, which Vercel Cron sends when the
 * CRON_SECRET environment variable is set. Without a configured secret
 * nothing is authorized: the endpoint is never open by accident.
 */
export function isAuthorizedCron(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export interface KeepaliveDeps {
  readonly secret: string | undefined;
  /** A trivial database query; throws when the database is unreachable. */
  readonly ping: () => Promise<void>;
}

/** Keeps the (free tier) database from pausing: authorized calls run one cheap query. */
export async function handleKeepalive(
  request: Request,
  deps: KeepaliveDeps,
): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  if (!isAuthorizedCron(request.headers.get("authorization"), deps.secret)) {
    return new Response("Unauthorized", { status: 401, headers });
  }
  try {
    await deps.ping();
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    console.error(
      "[keepalive] database query failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return new Response("Database unavailable", { status: 500, headers });
  }
}
