import type { DbClient } from "@/shared/supabase/types";
import type { AnalyticsReader } from "../domain/analytics-reader";

/**
 * Aggregates computed in the database by two functions that run with the
 * caller's rights: with the artist's session RLS lets them see events; for
 * anyone else they return nothing.
 */
export function createSupabaseAnalyticsReader(db: DbClient): AnalyticsReader {
  const since = (date: Date | null) =>
    date ? { p_since: date.toISOString() } : {};
  return {
    async artworkTotals(from) {
      const { data, error } = await db.rpc(
        "analytics_artwork_totals",
        since(from),
      );
      if (error) throw error;
      return data.map((row) => ({
        artworkId: row.artwork_id,
        views: Number(row.views),
        downloads: Number(row.downloads),
      }));
    },
    async daily(from) {
      const { data, error } = await db.rpc("analytics_daily", since(from));
      if (error) throw error;
      return data.map((row) => ({
        day: row.day,
        views: Number(row.views),
        downloads: Number(row.downloads),
      }));
    },
  };
}
