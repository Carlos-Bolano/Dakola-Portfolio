import { describe, expect, it } from "vitest";
import {
  MAX_MESSAGES_PER_WINDOW,
  RATE_LIMIT_WINDOW_MS,
  isRateLimited,
  rateLimitWindowStart,
} from "./rate-limit";

describe("isRateLimited", () => {
  it("allows senders below the limit", () => {
    expect(isRateLimited(0)).toBe(false);
    expect(isRateLimited(MAX_MESSAGES_PER_WINDOW - 1)).toBe(false);
  });

  it("blocks senders that reached the limit", () => {
    expect(isRateLimited(MAX_MESSAGES_PER_WINDOW)).toBe(true);
    expect(isRateLimited(MAX_MESSAGES_PER_WINDOW + 10)).toBe(true);
  });

  it("takes a custom limit", () => {
    expect(isRateLimited(2, 3)).toBe(false);
    expect(isRateLimited(3, 3)).toBe(true);
  });
});

describe("rateLimitWindowStart", () => {
  it("is one window before now", () => {
    const now = new Date("2026-12-03T12:00:00.000Z");
    expect(rateLimitWindowStart(now).toISOString()).toBe(
      new Date(now.getTime() - RATE_LIMIT_WINDOW_MS).toISOString(),
    );
    expect(RATE_LIMIT_WINDOW_MS).toBe(60 * 60 * 1000);
  });
});
