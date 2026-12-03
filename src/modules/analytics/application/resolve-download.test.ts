import { describe, expect, it } from "vitest";
import type {
  AnalyticsEvent,
  DownloadCatalog,
  DownloadFiles,
  EventRecorder,
} from "../domain/event-recorder";
import { createResolveDownload } from "./resolve-download";

const ARTWORK = "a0000000-0000-4000-8000-000000000014";
const SESSION = "3f1c2b8e-5d4a-4e9b-8c7d-0a1b2c3d4e5f";
const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

function setup(
  options: {
    files?: Record<string, string>;
    artist?: boolean;
    fail?: boolean;
    missing?: boolean;
  } = {},
) {
  const events: AnalyticsEvent[] = [];
  const errors: unknown[] = [];
  const files = options.files ?? {
    [`${ARTWORK}:phone`]: "downloads/frog-phone.png",
  };
  const catalog: DownloadCatalog = {
    async find(artworkId, kind) {
      return files[`${artworkId}:${kind}`] ?? null;
    },
  };
  const filesPort: DownloadFiles = {
    async exists() {
      return !options.missing;
    },
  };
  const recorder: EventRecorder = {
    async record(event) {
      if (options.fail) throw new Error("database down");
      events.push(event);
      return true;
    },
  };
  const resolveDownload = createResolveDownload({
    catalog,
    files: filesPort,
    recorder,
    hashSession: (id) => `hash(${id})`,
    isArtist: async () => options.artist ?? false,
    onError: (error) => errors.push(error),
  });
  return { resolveDownload, events, errors };
}

const request = {
  artworkId: ARTWORK,
  kind: "phone",
  sessionId: SESSION,
  userAgent: BROWSER,
};

describe("resolveDownload", () => {
  it("logs the download and returns the public file path", async () => {
    const { resolveDownload, events } = setup();
    expect(await resolveDownload(request)).toEqual({
      status: "found",
      path: "downloads/frog-phone.png",
    });
    expect(events).toEqual([
      {
        kind: "download",
        artworkId: ARTWORK,
        downloadKind: "phone",
        sessionHash: `hash(${SESSION})`,
      },
    ]);
  });

  it.each([
    [
      "an unknown artwork",
      { artworkId: "a0000000-0000-4000-8000-0000000000ff" },
    ],
    ["a kind that has no file", { kind: "desktop" }],
    ["the original", { kind: "original" }],
    ["a path trick", { kind: "../originals" }],
    ["a malformed artwork id", { artworkId: "nope" }],
  ])("is not found for %s, and logs nothing", async (_label, override) => {
    const { resolveDownload, events } = setup();
    expect(await resolveDownload({ ...request, ...override })).toEqual({
      status: "not-found",
    });
    expect(events).toEqual([]);
  });

  it("still serves the file to bots and to the artist, without counting them", async () => {
    for (const override of [
      { userAgent: "Googlebot/2.1" },
      { userAgent: null },
    ]) {
      const { resolveDownload, events } = setup();
      expect(await resolveDownload({ ...request, ...override })).toEqual({
        status: "found",
        path: "downloads/frog-phone.png",
      });
      expect(events).toEqual([]);
    }
    const artist = setup({ artist: true });
    expect((await artist.resolveDownload(request)).status).toBe("found");
    expect(artist.events).toEqual([]);
  });

  it("never lets a failing event store block the download", async () => {
    const { resolveDownload, errors } = setup({ fail: true });
    expect(await resolveDownload(request)).toEqual({
      status: "found",
      path: "downloads/frog-phone.png",
    });
    expect(errors).toHaveLength(1);
  });
});

describe("resolveDownload when the file is missing from storage", () => {
  it("is not found and logs nothing", async () => {
    const { resolveDownload, events } = setup({ missing: true });
    expect(await resolveDownload(request)).toEqual({ status: "not-found" });
    expect(events).toEqual([]);
  });
});
