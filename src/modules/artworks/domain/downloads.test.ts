import { describe, expect, it } from "vitest";
import type { Download } from "./artwork";
import { visibleDownloads } from "./downloads";

const rows: Download[] = [
  { kind: "print", path: "p.pdf", enabled: true },
  { kind: "phone", path: "ph.png", enabled: true },
  { kind: "desktop", path: "d.png", enabled: false },
];

describe("visibleDownloads", () => {
  it("returns nothing when downloads are disabled on the artwork", () => {
    expect(visibleDownloads(false, rows)).toEqual([]);
  });

  it("drops disabled rows and orders phone, desktop, print", () => {
    expect(visibleDownloads(true, rows).map((r) => r.kind)).toEqual([
      "phone",
      "print",
    ]);
  });

  it("drops rows without a path", () => {
    expect(
      visibleDownloads(true, [{ kind: "phone", path: " ", enabled: true }]),
    ).toEqual([]);
  });

  it("returns nothing for no rows", () => {
    expect(visibleDownloads(true, [])).toEqual([]);
  });
});
