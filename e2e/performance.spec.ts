import { devices, expect, test, type Page } from "@playwright/test";

/**
 * Performance budget on a throttled phone: Largest Contentful Paint under
 * 2.5 s and Cumulative Layout Shift under 0.1, measured against the
 * production build (`next build && next start`, what the e2e web server runs).
 * See docs/performance-budget.md.
 */
const LCP_BUDGET_MS = 2500;
const CLS_BUDGET = 0.1;

// Mid-range phone: Pixel 5 viewport, 4x CPU slowdown, "slow 4G" network.
const NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

const PAGES = {
  home: "/en",
  collection: "/en/collections/creatures-with-hats",
  artwork: "/en/artwork/the-frog-who-dressed-up",
} as const;

test.use({ ...devices["Pixel 5"] });

async function measure(page: Page, path: string) {
  // Warm the server (cached data, route) so the run measures the page, not a
  // cold render after the content tests have invalidated the caches.
  await page.request.get(path);

  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", NETWORK);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.addInitScript(() => {
    const w = window as unknown as { __perf: { lcp: number; cls: number } };
    w.__perf = { lcp: 0, cls: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.__perf.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEntry[]) {
        const shift = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        };
        if (!shift.hadRecentInput) w.__perf.cls += shift.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  // LCP is final at the first input or when the page is hidden: scroll to
  // the end so late shifts (lazy images, fonts) are counted too.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  return page.evaluate(
    () =>
      (window as unknown as { __perf: { lcp: number; cls: number } }).__perf,
  );
}

for (const [name, path] of Object.entries(PAGES)) {
  test(`${name} stays within the mobile budget`, async ({ page }, info) => {
    test.setTimeout(90_000);
    const { lcp, cls } = await measure(page, path);
    console.log(
      `[perf] ${name}: LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(4)}`,
    );
    info.annotations.push({
      type: "perf",
      description: `LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(4)}`,
    });
    expect(lcp, "LCP").toBeGreaterThan(0);
    expect(lcp, "LCP (ms)").toBeLessThan(LCP_BUDGET_MS);
    expect(cls, "CLS").toBeLessThan(CLS_BUDGET);
  });
}
