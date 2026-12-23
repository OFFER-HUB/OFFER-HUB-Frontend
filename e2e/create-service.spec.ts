import { expect, test } from "@playwright/test";
import { BUYER_USER, SELLER_ID, json, seedSignedInSession } from "./fixtures";

const SELLER_USER = { ...BUYER_USER, id: SELLER_ID, username: "e2e_seller", type: "SELLER" as const };
const SERVICE_ID = "srv_e2e_service";
const DESCRIPTION = "A one-page landing site built with Next.js and Tailwind, ready to publish.";

test("a freelancer publishes a service with its package on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "cookie-consent",
      JSON.stringify({ version: "1.0", necessary: true, analytics: false, marketing: false, timestamp: "2026-01-01T00:00:00.000Z" })
    )
  );
  await seedSignedInSession(page, { user: SELLER_USER });

  let sent: Record<string, unknown> | null = null;
  await page.route("**/api/v1/**", (route) => json(route, {}));
  await page.route("**/api/v1/services/**", (route) => json(route, []));
  const service = () => ({ ...sent, id: SERVICE_ID, userId: SELLER_ID, status: "ACTIVE", totalOrders: 0, averageRating: null, createdAt: "2026-01-05T00:00:00.000Z", updatedAt: "2026-01-05T00:00:00.000Z" });
  await page.route(`**/api/v1/services/${SERVICE_ID}`, (route) => json(route, service()));
  await page.route("**/api/v1/services", (route) => {
    if (route.request().method() !== "POST") return json(route, []);
    sent = route.request().postDataJSON();
    return json(route, service(), 201);
  });

  await page.goto("/app/freelancer/services/new");
  await page.getByLabel("Service title").fill("Landing page in Next.js, mobile-first");
  await page.getByLabel("Category").selectOption("WEB_DEVELOPMENT");
  await page.getByLabel("Description").fill(DESCRIPTION);
  await page.getByLabel("Included item 1", { exact: true }).fill("Responsive landing page");
  await page.getByRole("button", { name: "Works on mobile 390px" }).click();
  await page.getByLabel("File formats you deliver").fill("HTML");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Figma,");
  await expect(page.getByRole("button", { name: "Remove Figma" })).toBeVisible();
  await page.getByLabel("Delivery time").fill("5");
  await page.getByLabel("Price (USDC)").fill("280");

  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  await page.getByRole("button", { name: "Publish service" }).click();
  await expect(page).toHaveURL(new RegExp(`/app/freelancer/services/${SERVICE_ID}$`));
  expect(sent).toEqual({
    title: "Landing page in Next.js, mobile-first",
    category: "WEB_DEVELOPMENT",
    description: DESCRIPTION,
    price: "280.00",
    deliveryDays: 5,
    deliverables: ["Responsive landing page"],
    acceptanceCriteria: [{ text: "Works on mobile 390px" }],
    revisionsIncluded: 2,
    formats: ["HTML", "Figma"],
    milestones: [],
  });
});
