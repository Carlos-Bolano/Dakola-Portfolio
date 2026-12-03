import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import {
  isSessionId,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "../domain/identifiers";

export interface AnalyticsSession {
  readonly id: string;
  /** True when the visitor had no valid cookie yet, so the response must set one. */
  readonly isNew: boolean;
}

/** The visitor's anonymous session: their cookie, or a fresh random id. */
export function readSession(request: NextRequest): AnalyticsSession {
  const existing = request.cookies.get(SESSION_COOKIE)?.value;
  if (isSessionId(existing)) return { id: existing, isNew: false };
  return { id: crypto.randomUUID(), isNew: true };
}

/**
 * Sets the cookie on a new session's response: httpOnly, random, nothing
 * personal in it, and only secure when the request came over https (so it
 * also works on plain http://localhost).
 */
export function attachSession<T extends NextResponse>(
  response: T,
  session: AnalyticsSession,
  request: NextRequest,
): T {
  if (!session.isNew) return response;
  const https =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
