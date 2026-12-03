import { NextResponse, type NextRequest } from "next/server";
import { composeAnalytics } from "@/modules/analytics/composition";
import {
  attachSession,
  readSession,
} from "@/modules/analytics/server/session-cookie";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { getSupabaseEnv } from "@/shared/supabase/env";

/**
 * A wallpaper or print download: logs it (once per session, file and day),
 * then redirects to the public file in the `media` bucket. Only the three
 * download kinds exist here, so the private originals are unreachable.
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/downloads/[artworkId]/[kind]">,
) {
  const { artworkId, kind } = await ctx.params;
  const session = readSession(request);

  const result = await composeAnalytics().resolveDownload({
    artworkId,
    kind,
    sessionId: session.id,
    userAgent: request.headers.get("user-agent"),
  });

  if (result.status === "not-found") {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const response = NextResponse.redirect(
    buildPublicMediaUrl(getSupabaseEnv().url, result.path),
    302,
  );
  response.headers.set("Cache-Control", "no-store");
  return attachSession(response, session, request);
}
