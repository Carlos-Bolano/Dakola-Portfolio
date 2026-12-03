import { describe, expect, it } from "vitest";
import {
  isSessionId,
  isUuid,
  parseDownloadKind,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "./identifiers";

describe("isUuid", () => {
  it("accepts a canonical uuid in any case", () => {
    expect(isUuid("a0000000-0000-4000-8000-000000000014")).toBe(true);
    expect(isUuid("A0000000-0000-4000-8000-00000000001F")).toBe(true);
  });

  it.each([
    "",
    "not-a-uuid",
    "a0000000-0000-4000-8000-00000000001",
    "a0000000-0000-4000-8000-0000000000145",
    "a0000000000040008000000000000014",
    "a0000000-0000-4000-8000-00000000001g",
    "../originals",
  ])("rejects %j", (value) => {
    expect(isUuid(value)).toBe(false);
  });

  it("rejects non-strings", () => {
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid(14)).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid({})).toBe(false);
  });
});

describe("parseDownloadKind", () => {
  it("accepts the three kinds only", () => {
    expect(parseDownloadKind("phone")).toBe("phone");
    expect(parseDownloadKind("desktop")).toBe("desktop");
    expect(parseDownloadKind("print")).toBe("print");
    expect(parseDownloadKind("original")).toBeNull();
    expect(parseDownloadKind("originals")).toBeNull();
    expect(parseDownloadKind("PHONE")).toBeNull();
    expect(parseDownloadKind("")).toBeNull();
    expect(parseDownloadKind(undefined)).toBeNull();
  });
});

describe("session id", () => {
  it("accepts a random uuid and nothing else", () => {
    expect(isSessionId("3f1c2b8e-5d4a-4e9b-8c7d-0a1b2c3d4e5f")).toBe(true);
    expect(isSessionId("3F1C2B8E-5D4A-4E9B-8C7D-0A1B2C3D4E5F")).toBe(false);
    expect(isSessionId("someone@example.com")).toBe(false);
    expect(isSessionId("")).toBe(false);
    expect(isSessionId(undefined)).toBe(false);
  });

  it("names the cookie and keeps it for thirty days", () => {
    expect(SESSION_COOKIE).toBe("dk_sid");
    expect(SESSION_MAX_AGE_SECONDS).toBe(60 * 60 * 24 * 30);
  });
});
