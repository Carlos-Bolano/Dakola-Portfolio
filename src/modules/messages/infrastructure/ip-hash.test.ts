import { describe, expect, it } from "vitest";
import { clientIpFrom, hashIp } from "./ip-hash";

describe("hashIp", () => {
  it("is stable, keyed and never contains the address", () => {
    const a = hashIp("203.0.113.9", "secret-1");
    expect(a).toBe(hashIp("203.0.113.9", "secret-1"));
    expect(a).not.toBe(hashIp("203.0.113.9", "secret-2"));
    expect(a).not.toBe(hashIp("203.0.113.10", "secret-1"));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("203");
  });
});

describe("clientIpFrom", () => {
  it("takes the first address of x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": " 203.0.113.9 , 10.0.0.1",
    });
    expect(clientIpFrom(headers)).toBe("203.0.113.9");
  });

  it("falls back to x-real-ip, then to null", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe(
      "198.51.100.2",
    );
    expect(clientIpFrom(new Headers())).toBeNull();
  });
});
