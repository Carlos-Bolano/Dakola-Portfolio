import type { DownloadKind } from "@/modules/artworks/domain/artwork";

export type AnalyticsEvent =
  | {
      readonly kind: "view";
      readonly artworkId: string;
      readonly sessionHash: string;
    }
  | {
      readonly kind: "download";
      readonly artworkId: string;
      readonly downloadKind: DownloadKind;
      readonly sessionHash: string;
    };

/** Stores analytics events. Implemented with the server-only service-role client. */
export interface EventRecorder {
  /**
   * Stores the event when it is valid (published artwork, enabled file for a
   * download) and the session has not already produced the same event today.
   * Resolves true when a row was stored, false when it was skipped.
   */
  record(event: AnalyticsEvent): Promise<boolean>;
}

/** The public file behind a download. Only enabled downloads of published artworks resolve. */
export interface DownloadCatalog {
  /** Path inside the public `media` bucket, or null when there is nothing to serve. */
  find(artworkId: string, kind: DownloadKind): Promise<string | null>;
}

/** Knows whether a file really is in the public `media` bucket. */
export interface DownloadFiles {
  /** True only when the object exists; any doubt (including errors) is false. */
  exists(path: string): Promise<boolean>;
}
