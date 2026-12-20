import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Order } from "../src/types/order.types";
import { BUYER_USER, ORDER_ID, SELLER_ID, buildOrder, json, seedSignedInSession } from "./fixtures";

const SELLER_USER = { ...BUYER_USER, id: SELLER_ID, username: "e2e_seller", type: "SELLER" as const };
const inHours = (hours: number): string => new Date(Date.now() + hours * 3_600_000 + 60_000).toISOString();
const LONG_TITLE =
  "Landing page redesign for a specialty coffee shop, with a new logo, brand guide, menu photos, social media avatar and a booking form in two languages";

async function openOrder(page: Page, role: "buyer" | "seller", overrides: Partial<Order>): Promise<void> {
  await seedSignedInSession(page, role === "seller" ? { user: SELLER_USER } : {});
  await page.route("**/api/v1/**", (route) => json(route, {}));
  await page.route("**/api/v1/reviews/order/**", (route) => json(route, { mine: null, theirs: null, revealsAt: null }));
  await page.route(`**/api/v1/orders/${ORDER_ID}/payout`, (route) => route.fulfill({ status: 404, json: { error: { message: "Not found" } } }));
  await page.route(`**/api/v1/orders/${ORDER_ID}`, (route) =>
    json(route, buildOrder({ metadata: {}, title: LONG_TITLE, ...overrides }))
  );
  await page.goto(`/app/orders/${ORDER_ID}`);
}

const CASES: { name: string; role: "buyer" | "seller"; order: Partial<Order>; button: string }[] = [
  { name: "awaiting payment, client", role: "buyer", order: { status: "ORDER_CREATED", paymentDueAt: inHours(70) }, button: "Lock payment" },
  { name: "in progress, freelancer", role: "seller", order: { status: "IN_PROGRESS", deliveryDueAt: inHours(74) }, button: "Submit delivery" },
  { name: "in review, client", role: "buyer", order: { status: "DELIVERED", revisionsUsed: 1, reviewEndsAt: inHours(102) }, button: "Approve & release" },
  // Disabled until the claim flow has its own issue, but it must already be in its place
  { name: "ready to claim, freelancer", role: "seller", order: { status: "DELIVERED", claimable: true, revisionsUsed: 0, reviewEndsAt: inHours(-2) }, button: "Claim payment" },
  { name: "in dispute, the side that must answer", role: "seller", order: { status: "DISPUTED", dispute: { id: "dsp_1", status: "OPEN", openedBy: "BUYER", responseDueAt: inHours(80) } }, button: "Respond" },
  { name: "completed, freelancer", role: "seller", order: { status: "COMPLETED", nextActor: "SELLER", nextAction: "SIGN_PAYOUT" }, button: "Go to the withdrawal" },
];

const banner = (page: Page, title: string | RegExp): Locator => page.getByRole("region", { name: title });
const topOf = async (element: Locator): Promise<number> => (await element.boundingBox())?.y ?? Number.NaN;

/** On a phone, what to do comes before the content, even with a title of three lines. */
test.describe("order page at 390x844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const { name, role, order, button } of CASES) {
    test(`${name}: the main button needs no scrolling`, async ({ page }) => {
      await openOrder(page, role, order);
      const primary = banner(page, /^Your move/).getByRole("button", { name: button, exact: true });
      await expect(primary).toBeInViewport({ ratio: 1 });
      expect(await topOf(primary)).toBeLessThanOrEqual(520);
    });
  }

  test("waiting for the other side: the whole banner is visible", async ({ page }) => {
    await openOrder(page, "buyer", { status: "IN_PROGRESS", deliveryDueAt: inHours(74) });
    await expect(banner(page, /e2e_seller/).first()).toBeInViewport({ ratio: 1 });
  });

  test("banner, money and deadline, actions, progress and tabs, in that order", async ({ page }) => {
    await openOrder(page, "buyer", { status: "DELIVERED", revisionsUsed: 1, reviewEndsAt: inHours(102) });
    const progress = page.getByRole("list", { name: "Order progress" }).filter({ visible: true });
    await expect(progress).toBeVisible();
    const tops = await Promise.all(
      [
        banner(page, /^Your move/),
        page.getByText("Review ends").filter({ visible: true }).first(),
        banner(page, "Review Delivery #2").last(),
        progress,
        page.getByRole("tablist"),
      ].map(topOf)
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    const card = progress.locator("..");
    expect((await card.boundingBox())?.height).toBeLessThanOrEqual(56);
  });

  test("an error on top doesn't push the main button off the screen", async ({ page }) => {
    await openOrder(page, "buyer", { status: "DELIVERED", revisionsUsed: 1, reviewEndsAt: inHours(102) });
    await page.getByRole("button", { name: "Order options" }).click();
    await page.route(`**/api/v1/orders/${ORDER_ID}`, (route) => route.abort());
    await page.getByRole("menuitem", { name: "Refresh now" }).click();
    await expect(page.getByText("Could not refresh the order. Try again.")).toBeVisible();
    await expect(banner(page, /^Your move/).getByRole("button")).toBeInViewport({ ratio: 1 });
  });
});

test("nothing scrolls sideways at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openOrder(page, "buyer", { status: "REVISION_REQUESTED", revisionsUsed: 1, revisionDueAt: inHours(50) });
  await expect(page.getByRole("tablist")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
