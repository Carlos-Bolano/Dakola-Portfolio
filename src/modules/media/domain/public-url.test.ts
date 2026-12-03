import { describe, expect, it } from "vitest";
import { buildPublicMediaUrl } from "./public-url";

describe("buildPublicMediaUrl", () => {
  it("points at the public media bucket", () => {
    expect(buildPublicMediaUrl("http://127.0.0.1:54321", "a/b.webp")).toBe(
      "http://127.0.0.1:54321/storage/v1/object/public/media/a/b.webp",
    );
  });

  it("tolerates slashes at the seams and encodes segments", () => {
    expect(buildPublicMediaUrl("https://x.co/", "/a b/c.webp")).toBe(
      "https://x.co/storage/v1/object/public/media/a%20b/c.webp",
    );
  });
});
