import { describe, expect, it } from "vitest";
import { hashSession } from "./session-hash";

describe("hashSession", () => {
  const id = "3f1c2b8e-5d4a-4e9b-8c7d-0a1b2c3d4e5f";

  it("is a stable hex digest that does not contain the id", () => {
    const hash = hashSession(id, "secret");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashSession(id, "secret"));
    expect(hash).not.toContain(id);
  });

  it("changes with the key and with the session", () => {
    expect(hashSession(id, "other-secret")).not.toBe(hashSession(id, "secret"));
    expect(hashSession("another", "secret")).not.toBe(
      hashSession(id, "secret"),
    );
  });

  it("is domain separated from other keyed hashes made with the same key", async () => {
    const { hashIp } =
      await import("@/modules/messages/infrastructure/ip-hash");
    expect(hashSession(id, "secret")).not.toBe(hashIp(id, "secret"));
  });
});
