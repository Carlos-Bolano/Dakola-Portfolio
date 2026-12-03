import "server-only";
import {
  createServiceSupabase,
  getServiceRoleKey,
} from "@/shared/supabase/service";
import { createRecordView } from "./application/record-view";
import { createResolveDownload } from "./application/resolve-download";
import { createStorageDownloadFiles } from "./infrastructure/storage-download-files";
import { hashSession } from "./infrastructure/session-hash";
import {
  createSupabaseDownloadCatalog,
  createSupabaseEventRecorder,
} from "./infrastructure/supabase-event-recorder";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { isArtistRequest } from "./server/is-artist-request";

/**
 * Composition root for counting views and downloads: the one place that picks
 * adapters. Writes use the server-only service-role client; session ids are
 * only ever stored as a keyed hash (HMAC with the service-role key, as the
 * contact form does for IP addresses).
 */
export function composeAnalytics() {
  const db = createServiceSupabase();
  const key = getServiceRoleKey();
  const recorder = createSupabaseEventRecorder(db);
  const common = {
    recorder,
    hashSession: (sessionId: string) => hashSession(sessionId, key),
    isArtist: isArtistRequest,
    onError: (error: unknown) =>
      console.error(
        "[analytics] could not record an event",
        error instanceof Error ? error.message : "unknown error",
      ),
  };
  return {
    recordView: createRecordView(common),
    resolveDownload: createResolveDownload({
      ...common,
      catalog: createSupabaseDownloadCatalog(db),
      files: createStorageDownloadFiles(getSupabaseEnv().url),
    }),
  };
}
