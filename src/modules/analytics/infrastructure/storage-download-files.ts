import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import type { DownloadFiles } from "../domain/event-recorder";

/**
 * Asks the public `media` bucket whether a file exists with a HEAD request on
 * its public URL (no body is transferred). Anything but a success, including a
 * network error, counts as missing.
 */
export function createStorageDownloadFiles(
  supabaseUrl: string,
  fetchImpl: typeof fetch = fetch,
): DownloadFiles {
  return {
    async exists(path) {
      try {
        const response = await fetchImpl(
          buildPublicMediaUrl(supabaseUrl, path),
          { method: "HEAD", cache: "no-store" },
        );
        return response.ok;
      } catch {
        return false;
      }
    },
  };
}
