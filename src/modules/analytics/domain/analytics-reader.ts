import type { ArtworkTotals, DailyCount } from "./aggregate";

/** Read side for the studio. Implemented with the artist's session (RLS). */
export interface AnalyticsReader {
  /** Views and downloads per artwork since `since` (all time when null). */
  artworkTotals(since: Date | null): Promise<ArtworkTotals[]>;
  /** Views and downloads per UTC day since `since` (all time when null). */
  daily(since: Date | null): Promise<DailyCount[]>;
}
