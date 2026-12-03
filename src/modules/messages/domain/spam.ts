/** Fastest plausible time for a person to fill the form after it appeared. */
export const MIN_FILL_MS = 2000;

export type SpamVerdict = "honeypot" | "too-fast";

/**
 * Reads the client-measured fill time. A missing or unusable value (no
 * JavaScript, tampered field) means "unknown", never "too fast".
 */
export function parseFillMs(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw.trim() === "") return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.floor(value);
}

export interface SpamSignals {
  /** Value of the hidden field real visitors never see. */
  readonly honeypot: string;
  readonly fillMs: number | null;
}

export function detectSpam(signals: SpamSignals): SpamVerdict | null {
  if (signals.honeypot.trim() !== "") return "honeypot";
  if (signals.fillMs !== null && signals.fillMs < MIN_FILL_MS)
    return "too-fast";
  return null;
}
