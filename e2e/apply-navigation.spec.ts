import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { BUYER_ID, BUYER_USER, ORDER_ID, SELLER_ID, seedSignedInSession } from "./fixtures";

const SELLER_USER = { ...BUYER_USER, id: SELLER_ID, username: "e2e_seller", type: "SELLER" as const };
const JOB_ID = "ofr_e2e_apply_job";
const CREATED = "2026-01-01T00:00:00.000Z";

function job() {
  return {
    id: JOB_ID,
    title: "Logo for a bakery",
    description: "We need a logo for our bakery.",
    category: "DESIGN",
    budget: "300.00",
    deadline: "2027-01-01T00:00:00.000Z",
    status: "ACTIVE",
    createdAt: CREATED,
    userId: BUYER_ID,
    applicantsCount: 0,
    user: { id: BUYER_ID, username: "e2e_buyer", firstName: "Ana", lastName: "Paz" },
    attachments: [],
  };
}

function proposal(id: string, title: string, status: string, orderId: string | null = null) {
  return {
    id,
    offerId: JOB_ID,
    freelancerId: SELLER_ID,
    coverLetter: "I have made twenty logos for small shops and bakeries.",
    proposedRate: "280.00",
    status,
    orderId,
    createdAt: CREATED,
    updatedAt: CREATED,
    offer: { id: JOB_ID, title, budget: "300.00", userId: BUYER_ID },
  };
}

async function mockApi(page: Page, path: string, answer: () => unknown, status = 200): Promise<void> {
  await page.route(`**/api/v1${path}`, (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ data: answer() }) })
  );
}

async function seedSeller(page: Page): Promise<void> {
  await seedSignedInSession(page, { user: SELLER_USER });
  await mockApi(page, "/**", () => ({}));
  await mockApi(page, "/conversations*", () => []);
}

test("sending a proposal stays on the job and links to it in My proposals (#659)", async ({ page }) => {
  let applied = false;
  await seedSeller(page);
  await mockApi(page, `/offers/marketplace/offers/${JOB_ID}`, job);
  await mockApi(page, "/applications/my*", () => (applied ? [proposal("app_new", "Logo for a bakery", "PENDING")] : []));
  await page.route(`**/api/v1/applications/offers/${JOB_ID}`, async (route) => {
    applied = true;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ data: proposal("app_new", "Logo for a bakery", "PENDING") }),
    });
  });

  await page.goto(`/marketplace/offers/${JOB_ID}`);
  await page.getByRole("button", { name: "Send a proposal" }).click();
  await page.getByPlaceholder("I'm interested in this project because...").fill(
    "I have made twenty logos for small shops and bakeries, and I can start today."
  );
  await page.getByRole("button", { name: "Send proposal" }).click();

  const toast = page.getByRole("status").filter({ hasText: "Proposal sent." });
  await expect(toast).toBeVisible();
  await expect(toast.getByRole("link", { name: "View proposal" })).toHaveAttribute(
    "href",
    "/app/freelancer/applications?highlight=app_new"
  );
  await expect(page).toHaveURL(`/marketplace/offers/${JOB_ID}`);
  await expect(page.getByRole("link", { name: "View proposal" }).last()).toHaveAttribute(
    "href",
    "/app/freelancer/applications?highlight=app_new"
  );
});

test("a chosen proposal links to its own order, never the order list (#659)", async ({ page }) => {
  await seedSeller(page);
  await mockApi(page, `/offers/marketplace/offers/${JOB_ID}`, job);
  await mockApi(page, "/applications/my*", () => [proposal("app_won", "Logo for a bakery", "CHOSEN", ORDER_ID)]);

  await page.goto(`/marketplace/offers/${JOB_ID}`);
  await expect(page.getByRole("link", { name: "Go to your order" })).toHaveAttribute("href", `/app/orders/${ORDER_ID}`);
});

test("My proposals scrolls to, focuses and rings the linked proposal (#659)", async ({ page }) => {
  await seedSeller(page);
  const list = Array.from({ length: 8 }, (_, i) => proposal(`app_${i}`, `Job number ${i}`, "PENDING"));
  await mockApi(page, "/applications/my*", () => list);

  await page.goto("/app/freelancer/applications?highlight=app_7");
  const heading = page.getByRole("heading", { name: "Job number 7" });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(page.locator("#proposal-app_7")).toHaveClass(/ring-2/);
  await expect(page.locator("#proposal-app_7")).not.toHaveClass(/ring-2/, { timeout: 4000 });
});
