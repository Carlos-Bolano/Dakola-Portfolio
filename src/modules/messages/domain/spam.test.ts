import { describe, expect, it } from "vitest";
import { detectSpam, MIN_FILL_MS, parseFillMs } from "./spam";

describe("parseFillMs", () => {
  it("reads whole milliseconds", () => {
    expect(parseFillMs("2500")).toBe(2500);
    expect(parseFillMs(" 40 ")).toBe(40);
  });

  it("treats a missing or unusable value as unknown", () => {
    for (const raw of [null, undefined, "", "abc", "NaN", "-5", "1e400"]) {
      expect(parseFillMs(raw), String(raw)).toBeNull();
    }
  });
});

describe("detectSpam", () => {
  it("passes a human who took their time", () => {
    expect(detectSpam({ honeypot: "", fillMs: MIN_FILL_MS })).toBeNull();
    expect(detectSpam({ honeypot: "", fillMs: 60_000 })).toBeNull();
  });

  it("flags a filled honeypot, even with a plausible fill time", () => {
    expect(detectSpam({ honeypot: "http://spam", fillMs: 60_000 })).toBe(
      "honeypot",
    );
    expect(detectSpam({ honeypot: "  x ", fillMs: null })).toBe("honeypot");
  });

  it("flags a form sent faster than a person could fill it", () => {
    expect(detectSpam({ honeypot: "", fillMs: MIN_FILL_MS - 1 })).toBe(
      "too-fast",
    );
    expect(detectSpam({ honeypot: "", fillMs: 0 })).toBe("too-fast");
  });

  it("cannot judge speed without JavaScript, so it lets the message through", () => {
    expect(detectSpam({ honeypot: "", fillMs: null })).toBeNull();
  });

  it("checks the honeypot before the fill time", () => {
    expect(detectSpam({ honeypot: "x", fillMs: 1 })).toBe("honeypot");
  });
});
