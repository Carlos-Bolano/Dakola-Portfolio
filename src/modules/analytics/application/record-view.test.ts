import { describe, expect, it } from "vitest";
import type { AnalyticsEvent, EventRecorder } from "../domain/event-recorder";
import { createRecordView } from "./record-view";

const ARTWORK = "a0000000-0000-4000-8000-000000000014";
const SESSION = "3f1c2b8e-5d4a-4e9b-8c7d-0a1b2c3d4e5f";
const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

function setup(
  options: { stored?: boolean; artist?: boolean; fail?: boolean } = {},
) {
  const events: AnalyticsEvent[] = [];
  const errors: unknown[] = [];
  const recorder: EventRecorder = {
    async record(event) {
      if (options.fail) throw new Error("database down");
      events.push(event);
      return options.stored ?? true;
    },
  };
  const recordView = createRecordView({
    recorder,
    hashSession: (id) => `hash(${id})`,
    isArtist: async () => options.artist ?? false,
    onError: (error) => errors.push(error),
  });
  return { recordView, events, errors };
}

describe("recordView", () => {
  it("stores a view under the hashed session, never the raw id", async () => {
    const { recordView, events } = setup();
    const result = await recordView({
      artworkId: ARTWORK,
      sessionId: SESSION,
      userAgent: BROWSER,
    });
    expect(result).toBe("recorded");
    expect(events).toEqual([
      { kind: "view", artworkId: ARTWORK, sessionHash: `hash(${SESSION})` },
    ]);
    expect(JSON.stringify(events)).not.toContain(`"${SESSION}"`);
  });

  it("reports a repeat the store skipped as a duplicate", async () => {
    const { recordView } = setup({ stored: false });
    expect(
      await recordView({
        artworkId: ARTWORK,
        sessionId: SESSION,
        userAgent: BROWSER,
      }),
    ).toBe("duplicate");
  });

  it.each([undefined, null, "", "nope", 14, "../originals"])(
    "rejects the artwork id %j without touching the store",
    async (artworkId) => {
      const { recordView, events } = setup();
      expect(
        await recordView({ artworkId, sessionId: SESSION, userAgent: BROWSER }),
      ).toBe("invalid");
      expect(events).toEqual([]);
    },
  );

  it("ignores bots and requests without a user agent", async () => {
    const { recordView, events } = setup();
    for (const userAgent of ["Googlebot/2.1", "curl/8.5.0", null]) {
      expect(
        await recordView({ artworkId: ARTWORK, sessionId: SESSION, userAgent }),
      ).toBe("ignored");
    }
    expect(events).toEqual([]);
  });

  it("ignores the signed-in artist browsing the site", async () => {
    const { recordView, events } = setup({ artist: true });
    expect(
      await recordView({
        artworkId: ARTWORK,
        sessionId: SESSION,
        userAgent: BROWSER,
      }),
    ).toBe("ignored");
    expect(events).toEqual([]);
  });

  it("never throws: a failing store is reported and the view is simply lost", async () => {
    const { recordView, errors } = setup({ fail: true });
    expect(
      await recordView({
        artworkId: ARTWORK,
        sessionId: SESSION,
        userAgent: BROWSER,
      }),
    ).toBe("failed");
    expect(errors).toHaveLength(1);
  });
});
