import { expect, test } from "@playwright/test";

/** The workspace page template, on its demo page. */
test.describe("workspace template", () => {
  test("on a phone the primary action is in the first viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/labs/workspace");

    const primary = page.getByRole("button", { name: "Approve and release" });
    await expect(primary).toBeInViewport({ ratio: 1 });
    expect((await primary.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(await page.locator("main").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });

  test("on desktop the aside stays below the header while the page scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/labs/workspace");

    const payment = page.getByRole("region", { name: "Payment" });
    const before = (await payment.boundingBox())?.y ?? 0;
    await page.locator("main").evaluate((el) => el.scrollTo({ top: 500, behavior: "instant" }));

    // 80px header + 16px
    await expect.poll(async () => Math.round((await payment.boundingBox())?.y ?? 0)).toBe(96);
    expect(before).toBeGreaterThan(96);
  });
});
