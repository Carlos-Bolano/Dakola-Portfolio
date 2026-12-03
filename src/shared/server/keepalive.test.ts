import { describe, expect, it, vi } from "vitest";
import { handleKeepalive, isAuthorizedCron } from "./keepalive";

const SECRET = "s3cret-value-of-reasonable-length";

function request(authorization?: string) {
  return new Request("http://localhost/api/keepalive", {
    headers: authorization ? { authorization } : {},
  });
}

describe("isAuthorizedCron", () => {
  it("accepts exactly the bearer secret", () => {
    expect(isAuthorizedCron(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it.each([
    null,
    "",
    SECRET,
    `bearer ${SECRET}`,
    `Bearer ${SECRET} `,
    `Bearer ${SECRET}x`,
    "Bearer wrong",
    "Basic abc",
  ])("rejects %j", (header) => {
    expect(isAuthorizedCron(header, SECRET)).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer undefined", undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
    expect(isAuthorizedCron(null, "")).toBe(false);
  });
});

describe("handleKeepalive", () => {
  it("answers 401 without touching the database when unauthorized", async () => {
    const ping = vi.fn(async () => {});
    const response = await handleKeepalive(request(), { secret: SECRET, ping });
    expect(response.status).toBe(401);
    expect(ping).not.toHaveBeenCalled();
  });

  it("answers 401 for a wrong secret", async () => {
    const ping = vi.fn(async () => {});
    const response = await handleKeepalive(request("Bearer nope"), {
      secret: SECRET,
      ping,
    });
    expect(response.status).toBe(401);
    expect(ping).not.toHaveBeenCalled();
  });

  it("answers 401 when CRON_SECRET is not set, even for an empty bearer", async () => {
    const ping = vi.fn(async () => {});
    const response = await handleKeepalive(request("Bearer "), {
      secret: undefined,
      ping,
    });
    expect(response.status).toBe(401);
    expect(ping).not.toHaveBeenCalled();
  });

  it("runs the query and answers 200 when authorized", async () => {
    const ping = vi.fn(async () => {});
    const response = await handleKeepalive(request(`Bearer ${SECRET}`), {
      secret: SECRET,
      ping,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(ping).toHaveBeenCalledOnce();
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 500 without leaking details when the query fails", async () => {
    const response = await handleKeepalive(request(`Bearer ${SECRET}`), {
      secret: SECRET,
      ping: async () => {
        throw new Error("connection string postgres://secret");
      },
    });
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("postgres://");
  });
});
