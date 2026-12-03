import { expect, test, type Locator, type Page } from "@playwright/test";

const HATS = "/en/collections/creatures-with-hats";
const FROG = "/en/artwork/the-frog-who-dressed-up";

test.describe("custom cursor", () => {
  test("follows a fine pointer, is inert and keeps the native cursor", async ({
    page,
  }) => {
    await page.goto("/en");
    const root = page.getByTestId("custom-cursor");
    await expect(root).toHaveAttribute("aria-hidden", "true");
    await page.mouse.move(300, 300);
    const dot = page.getByTestId("cursor-dot");
    await expect(dot).toBeVisible();
    await expect(dot).toHaveCSS("pointer-events", "none");
    await expect(page.getByTestId("cursor-trail")).toHaveCSS(
      "pointer-events",
      "none",
    );
    await expect(page.locator("body")).not.toHaveCSS("cursor", "none");
    const box = await dot.boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - 300)).toBeLessThan(3);
    expect(Math.abs(box!.y + box!.height / 2 - 300)).toBeLessThan(3);
  });

  test("turns into a star over artwork", async ({ page }) => {
    await page.goto(HATS);
    const dot = page.getByTestId("cursor-dot");
    await page.mouse.move(5, 5);
    await expect(dot).not.toHaveAttribute("data-over", "art");
    await page.locator("main [data-art]").first().hover();
    await expect(dot).toHaveAttribute("data-over", "art");
  });

  test("never intercepts clicks", async ({ page }) => {
    await page.goto("/en");
    await page.mouse.move(400, 400);
    const link = page.getByRole("link", { name: "Collections" }).first();
    await link.click();
    await expect(page).toHaveURL(/\/en\/collections$/);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("drops the trail but keeps the dot", async ({ page }) => {
      await page.goto("/en");
      await page.mouse.move(200, 200);
      await expect(page.getByTestId("cursor-dot")).toBeVisible();
      await expect(page.getByTestId("cursor-trail")).toBeHidden();
    });
  });

  test.describe("touch", () => {
    test.use({ hasTouch: true, isMobile: true });
    test("is not rendered at all", async ({ page }) => {
      await page.goto("/en");
      await page.waitForLoadState("networkidle");
      expect(
        await page.evaluate(
          () => matchMedia("(hover: hover) and (pointer: fine)").matches,
        ),
      ).toBe(false);
      await expect(page.getByTestId("custom-cursor")).toHaveCount(0);
      await expect(page.locator("body")).not.toHaveCSS("cursor", "none");
    });
  });
});

test.describe("scroll reveals", () => {
  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("every revealable element is in the HTML and visible", async ({
      page,
    }) => {
      await page.goto("/en");
      const items = page.locator("[data-reveal]");
      expect(await items.count()).toBeGreaterThan(0);
      for (const item of await items.all()) {
        await expect(item).toHaveCSS("opacity", "1");
      }
    });
  });

  const animations = (locator: Locator) =>
    locator.evaluate((el) => el.getAnimations().length);

  test("below-the-fold items wait, then reveal once when scrolled to, without touching attributes", async ({
    page,
  }) => {
    await page.goto("/en/sketchbook");
    const last = page.locator("[data-reveal]").last();
    await expect(last).toHaveCSS("opacity", "0");
    expect(await animations(last)).toBeGreaterThan(0);
    // React-owned attributes are never mutated: no state attribute, no style.
    await expect(last).not.toHaveAttribute("data-reveal-state", /.*/);
    await expect(last).not.toHaveAttribute("style", /opacity/);
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveCSS("opacity", "1");
    await expect.poll(() => animations(last)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(last).toHaveCSS("opacity", "1");
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("nothing is hidden or animated", async ({ page }) => {
      await page.goto("/en/sketchbook");
      await page.waitForLoadState("networkidle");
      const last = page.locator("[data-reveal]").last();
      await expect(last).toHaveCSS("opacity", "1");
      expect(await animations(last)).toBe(0);
    });
  });
});

test.describe("sketchbook motion", () => {
  test("a hover lifts a sheet but keeps its fixed tilt", async ({ page }) => {
    await page.goto("/en/sketchbook");
    const card = page.locator("figure").first();
    await card.scrollIntoViewIfNeeded();
    const matrix = () => card.evaluate((el) => getComputedStyle(el).transform);
    const before = await matrix();
    await card.hover();
    await expect.poll(matrix).not.toBe(before);
    const parse = (m: string) => {
      const [a, b] = m
        .replace(/matrix\(|\)/g, "")
        .split(",")
        .map(Number);
      return { angle: Math.atan2(b!, a!), scale: Math.hypot(a!, b!) };
    };
    // The lift eases in over 400ms: wait for it to settle.
    await expect
      .poll(async () => parse(await matrix()).scale)
      .toBeCloseTo(1.02, 2);
    const lifted = parse(await matrix());
    expect(Math.abs((lifted.angle * 180) / Math.PI)).toBeLessThanOrEqual(2.01);
    expect(Math.abs((lifted.angle * 180) / Math.PI)).toBeGreaterThan(0.5);
  });
});

interface Recorded {
  art: boolean;
  duration: number;
  from: string;
}

/** Records every Web Animations call (page turns and the hero expansion). */
async function recordAnimations(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __anims: Recorded[] };
    w.__anims = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (
      this: Element,
      keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
      options?: number | KeyframeAnimationOptions,
    ) {
      const frames = Array.isArray(keyframes) ? keyframes : [];
      w.__anims.push({
        art: this.hasAttribute("data-art"),
        duration: typeof options === "object" ? Number(options.duration) : 0,
        from: String(frames[0]?.transform ?? ""),
      });
      return original.call(this, keyframes, options);
    };
  });
}

const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { __anims: Recorded[] }).__anims);

const expansions = async (page: Page) =>
  (await recorded(page)).filter((a) => a.art && a.from.includes("translate("));

const HERO_PLATE = 'main a[href*="/artwork/"]';

test.describe("collection to artwork expansion", () => {
  test("the hero grows out of the plate that was clicked", async ({ page }) => {
    await recordAnimations(page);
    await page.goto(HATS);
    await page.waitForLoadState("networkidle");
    await page.locator(HERO_PLATE).first().click();
    await expect(page).toHaveURL(/\/en\/artwork\//);
    await expect.poll(async () => (await expansions(page)).length).toBe(1);
    const [flip] = await expansions(page);
    expect(flip!.duration).toBe(450);
    expect(flip!.from).toMatch(/scale\(/);
  });

  test("a direct visit does not expand", async ({ page }) => {
    await recordAnimations(page);
    await page.goto(FROG);
    await page.waitForLoadState("networkidle");
    expect(await expansions(page)).toHaveLength(0);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("does not run", async ({ page }) => {
      await recordAnimations(page);
      await page.goto(HATS);
      await page.waitForLoadState("networkidle");
      await page.locator(HERO_PLATE).first().click();
      await expect(page).toHaveURL(/\/en\/artwork\//);
      await page.waitForTimeout(800);
      expect(await expansions(page)).toHaveLength(0);
    });
  });
});

test.describe("page turn", () => {
  test("previous and next turn the page in their direction", async ({
    page,
  }) => {
    await recordAnimations(page);
    await page.goto(FROG);
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: /^Next/ }).click();
    await expect(page).not.toHaveURL(new RegExp(`${FROG}$`));
    await expect
      .poll(async () =>
        (await recorded(page)).find((a) => a.from === "translateX(24px)"),
      )
      .toMatchObject({ duration: 450 });
  });

  test("a first visit does not turn", async ({ page }) => {
    await recordAnimations(page);
    await page.goto(FROG);
    await page.waitForLoadState("networkidle");
    expect(
      (await recorded(page)).filter((a) => a.from.startsWith("translateX")),
    ).toHaveLength(0);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("pages do not turn", async ({ page }) => {
      await recordAnimations(page);
      await page.goto(FROG);
      await page.waitForLoadState("networkidle");
      await page.getByRole("link", { name: /^Next/ }).click();
      await expect(page).not.toHaveURL(new RegExp(`${FROG}$`));
      await page.waitForTimeout(800);
      expect(
        (await recorded(page)).filter((a) => a.from.startsWith("translateX")),
      ).toHaveLength(0);
    });
  });
});
