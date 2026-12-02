import { expect, test } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const { name, width, height } of viewports) {
  test(`design system sheet matches snapshot (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dev/design-system");
    await expect(
      page.getByRole("heading", { name: "The Field Guide to Small Residents" }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`design-system-${name}.png`, {
      fullPage: true,
    });
  });
}
