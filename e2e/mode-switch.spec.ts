import { test, expect } from "@playwright/test";
import { BUYER_USER, seedSignedInSession } from "./fixtures";

/** The sidebar switch and the page titles use the glossary's mode names (#633). */
test("switching mode changes the sidebar and the page title", async ({ page }) => {
  await seedSignedInSession(page, { user: { ...BUYER_USER, type: "BOTH" } });
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {} }) })
  );
  // Lists: an object instead of a list crashes the app shell and the dashboards
  await page.route(/\/api\/v1\/(offers|orders|services|freelancer\/activities|client\/activities|chat\/conversations|applications)[^?]*(\?.*)?$/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) })
  );
  await page.route("**/api/v1/wallet", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { availableBalance: "25.00", reservedBalance: "0.00", currency: "USD" } }),
    })
  );

  await page.route("**/api/v1/freelancer/analytics/profile-views", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { points: [] } }) })
  );

  await page.goto("/app/client/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "Hiring · Home" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Post a job" })).toBeVisible();

  await page.getByRole("button", { name: "Switch to Working mode" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Working · Home" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New service" })).toBeVisible();

  await page.getByRole("button", { name: "Switch to Hiring mode" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hiring · Home" })).toBeVisible();
});
