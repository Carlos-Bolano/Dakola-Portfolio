export const MAX_MESSAGES_PER_WINDOW = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export function isRateLimited(
  recentCount: number,
  max: number = MAX_MESSAGES_PER_WINDOW,
): boolean {
  return recentCount >= max;
}

export function rateLimitWindowStart(now: Date): Date {
  return new Date(now.getTime() - RATE_LIMIT_WINDOW_MS);
}
