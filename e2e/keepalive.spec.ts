import { expect, test } from "@playwright/test";

test.describe("Vercel Cron keepalive", () => {
  test("refuses requests without the cron secret", async ({ request }) => {
    const response = await request.get("/api/keepalive");
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  });

  test("refuses a wrong or malformed secret", async ({ request }) => {
    for (const authorization of [
      "Bearer wrong-secret",
      "Bearer ",
      "Bearer undefined",
      "Basic YWRtaW46YWRtaW4=",
    ]) {
      const response = await request.get("/api/keepalive", {
        headers: { authorization },
      });
      expect(response.status(), authorization).toBe(401);
    }
  });
});
