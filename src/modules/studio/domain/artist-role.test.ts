import { describe, expect, it } from "vitest";
import { isArtist } from "./artist-role";

describe("isArtist", () => {
  it("accepts app_metadata.role = artist", () => {
    expect(isArtist({ app_metadata: { role: "artist" } })).toBe(true);
  });

  it("rejects other roles and a missing role", () => {
    expect(isArtist({ app_metadata: { role: "admin" } })).toBe(false);
    expect(isArtist({ app_metadata: {} })).toBe(false);
    expect(isArtist({})).toBe(false);
  });

  it("never trusts user_metadata", () => {
    expect(isArtist({ user_metadata: { role: "artist" } })).toBe(false);
  });

  it("rejects non-object input", () => {
    expect(isArtist(null)).toBe(false);
    expect(isArtist(undefined)).toBe(false);
    expect(isArtist("artist")).toBe(false);
    expect(isArtist({ app_metadata: "artist" })).toBe(false);
  });
});
