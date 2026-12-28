import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { BUYER_ID, ORDER_ID, SELLER_ID, buildOrder, seedSignedInSession } from "./fixtures";

const JOB_ID = "ofr_e2e_job";
const CREATED = "2026-01-01T00:00:00.000Z";

function proposal(id: string, firstName: string, status: string, orderId: string | null = null) {
  return {
    id,
    offerId: JOB_ID,
    freelancerId: SELLER_ID,
    coverLetter: "I have made twenty logos for small shops.",
    proposedRate: "280.00",
    status,
    orderId,
    createdAt: CREATED,
    updatedAt: CREATED,
    freelancer: { id: SELLER_ID, username: firstName.toLowerCase(), firstName, lastName: "Paz" },
  };
}

async function mockApi(page: Page, path: string, answer: () => unknown, status = 200): Promise<void> {
  await page.route(`**/api/v1${path}`, (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ data: answer() }) })
  );
}

/** Choosing a proposal opens its unpaid order, and the job then waits for the payment. */
test("the client chooses a proposal and lands on the order awaiting payment", async ({ page }) => {
  let chosen = false;
  let idempotencyKey: string | undefined;
  const paymentDueAt = new Date(Date.now() + 72 * 3_600_000).toISOString();

  await seedSignedInSession(page);
  await mockApi(page, "/**", () => ({}));
  await mockApi(page, `/offers/${JOB_ID}`, () => ({
    id: JOB_ID,
    userId: BUYER_ID,
    title: "Logo for a bakery",
    description: "We need a logo.",
    category: "DESIGN",
    budget: "300.00",
    deliveryDays: 5,
    deadline: "2027-01-01T00:00:00.000Z",
    status: chosen ? "HIRING" : "ACTIVE",
    createdAt: CREATED,
    attachments: [],
  }));
  await mockApi(page, `/applications/offers/${JOB_ID}*`, () =>
    chosen
      ? [proposal("app_1", "Leo", "CHOSEN", ORDER_ID), proposal("app_2", "Ana", "ON_HOLD")]
      : [proposal("app_1", "Leo", "PENDING"), proposal("app_2", "Ana", "SHORTLISTED")]
  );
  await mockApi(page, `/orders/${ORDER_ID}`, () =>
    buildOrder({ source: "APPLICATION", status: "ORDER_CREATED", amount: "280.00", metadata: {}, paymentDueAt })
  );
  await page.route("**/api/v1/applications/app_1/choose", async (route) => {
    idempotencyKey = route.request().headers()["idempotency-key"];
    chosen = true;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          application: { id: "app_1", status: "CHOSEN" },
          order: { id: ORDER_ID, status: "ORDER_CREATED", paymentDueAt },
          onHoldCount: 1,
        },
      }),
    });
  });

  await page.goto(`/app/client/offers/${JOB_ID}`);
  await page.getByRole("button", { name: "Choose", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "Choose Leo Paz?" });
  await expect(dialog).toContainText("You'll have 72 hours to lock the payment.");
  await dialog.getByRole("button", { name: "Choose and continue to payment" }).click();

  await expect(page).toHaveURL(`/app/orders/${ORDER_ID}`);
  await expect(page.getByText("Awaiting payment").first()).toBeVisible();
  await expect(page.getByText(/^(2d 23h|3d 0h) left to pay\.$/)).toBeVisible();
  expect(idempotencyKey).toBeTruthy();

  await page.goto(`/app/client/offers/${JOB_ID}`);
  await expect(page.getByText(/^You chose Leo Paz\. Lock the payment by/)).toBeVisible();
  await expect(page.getByText("On hold", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose", exact: true })).toHaveCount(0);
});
