import { isBot } from "../domain/bot";
import type {
  DownloadCatalog,
  DownloadFiles,
  EventRecorder,
} from "../domain/event-recorder";
import { isUuid, parseDownloadKind } from "../domain/identifiers";

export interface ResolveDownloadInput {
  /** Straight from the URL: validated here. */
  readonly artworkId: unknown;
  readonly kind: unknown;
  readonly sessionId: string;
  readonly userAgent: string | null;
}

export type ResolveDownloadResult =
  | { readonly status: "found"; readonly path: string }
  | { readonly status: "not-found" };

export interface ResolveDownloadDeps {
  readonly catalog: DownloadCatalog;
  readonly files: DownloadFiles;
  readonly recorder: EventRecorder;
  readonly hashSession: (sessionId: string) => string;
  readonly isArtist: () => Promise<boolean>;
  readonly onError: (error: unknown) => void;
}

/**
 * Finds the public file for a download and counts it (once per session, file
 * and day). Only the three wallpaper/print kinds exist, so the private
 * originals can never be reached through here. Counting is best effort: a
 * failure there never keeps the visitor from the file.
 */
export function createResolveDownload(deps: ResolveDownloadDeps) {
  return async function resolveDownload(
    input: ResolveDownloadInput,
  ): Promise<ResolveDownloadResult> {
    const kind = parseDownloadKind(input.kind);
    if (!kind || !isUuid(input.artworkId)) return { status: "not-found" };
    const artworkId = input.artworkId;

    const path = await deps.catalog.find(artworkId, kind);
    if (!path) return { status: "not-found" };
    // A row without its file would redirect to a storage error and still count.
    if (!(await deps.files.exists(path))) return { status: "not-found" };

    if (!isBot(input.userAgent)) {
      try {
        if (!(await deps.isArtist())) {
          await deps.recorder.record({
            kind: "download",
            artworkId,
            downloadKind: kind,
            sessionHash: deps.hashSession(input.sessionId),
          });
        }
      } catch (error) {
        deps.onError(error);
      }
    }
    return { status: "found", path };
  };
}
