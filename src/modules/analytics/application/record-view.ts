import { isBot } from "../domain/bot";
import type { EventRecorder } from "../domain/event-recorder";
import { isUuid } from "../domain/identifiers";

export interface RecordViewInput {
  /** Straight from the request body: validated here. */
  readonly artworkId: unknown;
  /** The anonymous session id from the visitor's cookie. */
  readonly sessionId: string;
  readonly userAgent: string | null;
}

export type RecordViewResult =
  "recorded" | "duplicate" | "ignored" | "invalid" | "failed";

export interface RecordViewDeps {
  readonly recorder: EventRecorder;
  /** Keyed hash of the session id; the raw id is never stored. */
  readonly hashSession: (sessionId: string) => string;
  /** Whether the request comes from the signed-in artist (her own views do not count). */
  readonly isArtist: () => Promise<boolean>;
  readonly onError: (error: unknown) => void;
}

/** Counts one artwork view per session per day. Never throws. */
export function createRecordView(deps: RecordViewDeps) {
  return async function recordView(
    input: RecordViewInput,
  ): Promise<RecordViewResult> {
    if (!isUuid(input.artworkId)) return "invalid";
    if (isBot(input.userAgent)) return "ignored";
    try {
      if (await deps.isArtist()) return "ignored";
      const stored = await deps.recorder.record({
        kind: "view",
        artworkId: input.artworkId,
        sessionHash: deps.hashSession(input.sessionId),
      });
      return stored ? "recorded" : "duplicate";
    } catch (error) {
      deps.onError(error);
      return "failed";
    }
  };
}
