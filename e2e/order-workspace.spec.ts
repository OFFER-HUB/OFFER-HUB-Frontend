import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { E2E_ORDER_WORKSPACE_KEY } from "../src/lib/flags";
import type { Order } from "../src/types/order.types";
import { BUYER_USER, ORDER_ID, SELLER_ID, buildOrder, seedSignedInSession } from "./fixtures";

const SELLER_USER = { ...BUYER_USER, id: SELLER_ID, username: "e2e_seller", type: "SELLER" as const };
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000 + 60_000).toISOString();

async function openOrder(page: Page, role: "buyer" | "seller", overrides: Partial<Order>): Promise<void> {
  await seedSignedInSession(page, role === "seller" ? { user: SELLER_USER } : {});
  await page.addInitScript((key) => localStorage.setItem(key, "true"), E2E_ORDER_WORKSPACE_KEY);
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {} }) })
  );
  await page.route(`**/api/v1/orders/${ORDER_ID}`, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: buildOrder({ metadata: {}, ...overrides }) }) })
  );
  await page.goto(`/app/orders/${ORDER_ID}`);
}

/** With the new order page on, a phone shows what to do without scrolling. */
test.describe("order workspace at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("freelancer in progress: submit the delivery", async ({ page }) => {
    await openOrder(page, "seller", { status: "IN_PROGRESS", deliveryDueAt: inDays(3) });
    await expect(page.getByRole("heading", { name: "Your move: submit the delivery" })).toBeInViewport();
    await expect(page.getByRole("button", { name: "Submit delivery" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("client with a delivery: approve opens the release", async ({ page }) => {
    await openOrder(page, "buyer", { status: "DELIVERED", revisionsUsed: 0, reviewEndsAt: inDays(4) });
    await expect(page.getByRole("heading", { name: "Your move: review Delivery #1" })).toBeInViewport();
    const approve = page.getByRole("button", { name: "Approve & release" });
    await expect(approve).toBeInViewport({ ratio: 1 });
    await approve.click();
    await expect(page.getByRole("button", { name: "Confirm" })).toBeVisible();
  });
});
