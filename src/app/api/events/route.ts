import { NextResponse, type NextRequest } from "next/server";
import { composeAnalytics } from "@/modules/analytics/composition";
import {
  attachSession,
  readSession,
} from "@/modules/analytics/server/session-cookie";

/**
 * Counts an artwork view. The artwork page is static and cached, so it cannot
 * count anything itself: a tiny client component sends `{ artworkId }` here
 * after mount (navigator.sendBeacon). One view per session per artwork per
 * UTC day; bots, the artist and unpublished artworks are not counted.
 */
export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const artworkId =
    typeof body === "object" && body !== null && "artworkId" in body
      ? (body as { artworkId: unknown }).artworkId
      : undefined;

  const session = readSession(request);
  const result = await composeAnalytics().recordView({
    artworkId,
    sessionId: session.id,
    userAgent: request.headers.get("user-agent"),
  });

  const response =
    result === "invalid"
      ? new NextResponse(null, { status: 400 })
      : new NextResponse(null, { status: 204 });
  response.headers.set("Cache-Control", "no-store");
  return attachSession(response, session, request);
}
