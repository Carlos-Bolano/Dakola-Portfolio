import { handleKeepalive } from "@/shared/server/keepalive";
import { createPublicSupabase } from "@/shared/supabase/public";

/**
 * Daily Vercel Cron call (see vercel.json): one cheap query so the free
 * Supabase project never goes idle. Needs `Authorization: Bearer ${CRON_SECRET}`.
 */
export async function GET(request: Request) {
  return handleKeepalive(request, {
    secret: process.env.CRON_SECRET,
    ping: async () => {
      const { error } = await createPublicSupabase()
        .from("settings")
        .select("default_locale")
        .limit(1);
      if (error) throw error;
    },
  });
}
