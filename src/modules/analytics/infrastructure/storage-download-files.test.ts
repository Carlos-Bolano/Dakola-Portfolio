import { describe, expect, it } from "vitest";
import { createStorageDownloadFiles } from "./storage-download-files";

const URL_BASE = "http://127.0.0.1:54321";

describe("createStorageDownloadFiles", () => {
  it("sends a HEAD to the public URL and is true for a 200", async () => {
    const calls: { url: string; method?: string }[] = [];
    const files = createStorageDownloadFiles(URL_BASE, async (url, init) => {
      calls.push({ url: String(url), method: init?.method });
      return new Response(null, { status: 200 });
    });
    expect(await files.exists("downloads/a b.png")).toBe(true);
    expect(calls).toEqual([
      {
        url: `${URL_BASE}/storage/v1/object/public/media/downloads/a%20b.png`,
        method: "HEAD",
      },
    ]);
  });

  it("is false for a 400 or 404", async () => {
    for (const status of [400, 404]) {
      const files = createStorageDownloadFiles(
        URL_BASE,
        async () => new Response(null, { status }),
      );
      expect(await files.exists("downloads/x.png")).toBe(false);
    }
  });

  it("is false when the request fails", async () => {
    const files = createStorageDownloadFiles(URL_BASE, async () => {
      throw new Error("offline");
    });
    expect(await files.exists("downloads/x.png")).toBe(false);
  });
});
