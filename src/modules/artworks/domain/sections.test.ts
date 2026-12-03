import { describe, expect, it } from "vitest";
import { resolveSections, type SectionInput } from "./sections";

const full: SectionInput = {
  showProcess: true,
  showInspiration: true,
  showArtistNote: true,
  downloadsEnabled: true,
  story: "A story.",
  inspiration: "A bow tie.",
  artistNote: "I repainted the hat.",
  processImageCount: 4,
  detailImageCount: 3,
  detailRowCount: 6,
  downloadCount: 3,
};

const minimal: SectionInput = {
  ...full,
  inspiration: "",
  artistNote: "",
  processImageCount: 0,
  detailImageCount: 0,
  downloadCount: 0,
};

describe("resolveSections", () => {
  it("shows every section for a fully filled artwork", () => {
    expect(resolveSections(full)).toEqual({
      story: true,
      inspiration: true,
      process: true,
      lookCloser: true,
      artistNote: true,
      details: true,
      downloads: true,
    });
  });

  it("shows only story and details for a minimal artwork even with toggles on", () => {
    expect(resolveSections(minimal)).toEqual({
      story: true,
      inspiration: false,
      process: false,
      lookCloser: false,
      artistNote: false,
      details: true,
      downloads: false,
    });
  });

  it("hides a section whose toggle is off even when content exists", () => {
    const hidden = resolveSections({
      ...full,
      showProcess: false,
      showInspiration: false,
      showArtistNote: false,
      downloadsEnabled: false,
    });
    expect(hidden.process).toBe(false);
    expect(hidden.inspiration).toBe(false);
    expect(hidden.artistNote).toBe(false);
    expect(hidden.downloads).toBe(false);
    expect(hidden.lookCloser).toBe(true);
  });

  it("treats whitespace-only text as no content", () => {
    const s = resolveSections({ ...full, story: "  ", inspiration: "\n" });
    expect(s.story).toBe(false);
    expect(s.inspiration).toBe(false);
  });

  it("hides details when no row has a value", () => {
    expect(resolveSections({ ...full, detailRowCount: 0 }).details).toBe(false);
  });
});
