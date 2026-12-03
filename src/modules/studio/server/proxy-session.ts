import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { isArtist } from "../domain/artist-role";

const LOGIN_PATH = "/studio/login";

/**
 * Proxy step for `/studio/*`: refreshes the Supabase session cookies and sends
 * anyone who is not the artist to the login. This is an early, optimistic check;
 * the protected layout, every page and every Server Action verify again.
 */
export async function updateStudioSession(
  request: NextRequest,
): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Verifies the JWT (and refreshes it when it is about to expire).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const isLogin = request.nextUrl.pathname === LOGIN_PATH;

  if (claims && !isArtist(claims)) {
    // Signed in but not the artist: end that session.
    await supabase.auth.signOut();
  }

  if (!isLogin && !(claims && isArtist(claims))) {
    const redirect = NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    response.headers.forEach((value, key) => {
      if (key === "cache-control" || key === "expires" || key === "pragma") {
        redirect.headers.set(key, value);
      }
    });
    return redirect;
  }
  return response;
}
