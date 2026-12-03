import type { DbClient } from "@/shared/supabase/types";
import type {
  AnalyticsEvent,
  DownloadCatalog,
  EventRecorder,
} from "../domain/event-recorder";

/**
 * Writes events through `public.record_event` (service role only). The
 * function re-checks that the artwork is published and the download enabled,
 * and its unique indexes enforce one event per session, artwork (and file) per day.
 */
export function createSupabaseEventRecorder(db: DbClient): EventRecorder {
  return {
    async record(event: AnalyticsEvent) {
      const { data, error } = await db.rpc("record_event", {
        p_kind: event.kind,
        p_artwork_id: event.artworkId,
        p_session_hash: event.sessionHash,
        ...(event.kind === "download" && {
          p_download_kind: event.downloadKind,
        }),
      });
      if (error) throw error;
      return data === true;
    },
  };
}

/** Public file paths of enabled downloads of published artworks (service role). */
export function createSupabaseDownloadCatalog(db: DbClient): DownloadCatalog {
  return {
    async find(artworkId, kind) {
      const { data, error } = await db
        .from("downloads")
        .select("path, artworks!inner(status, downloads_enabled)")
        .eq("artwork_id", artworkId)
        .eq("kind", kind)
        .eq("enabled", true)
        .eq("artworks.status", "published")
        .eq("artworks.downloads_enabled", true)
        .maybeSingle();
      if (error) throw error;
      const path = data?.path.trim();
      return path ? path : null;
    },
  };
}
