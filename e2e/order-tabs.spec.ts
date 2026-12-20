import { expect, test } from "@playwright/test";
import { ORDER_ID, buildOrder, seedSignedInSession } from "./fixtures";

const SUBMITTED = "2026-11-18T16:02:00.000Z";
const DELIVERY = {
  id: "dlv_1",
  number: 1,
  status: "SUBMITTED",
  note: "First version",
  submittedAt: SUBMITTED,
  decidedAt: null,
  items: [{ id: "dli_1", kind: "FINAL", name: "kit.zip", mimeType: "application/zip", size: 2048, sha256: "9f2c", locked: true }],
  criteria: [],
};

test("the order tabs open on the delivery, stay in the URL and keep the final file locked", async ({ page }) => {
  await seedSignedInSession(page);
  await page.route("**/api/v1/**", (route) => route.fulfill({ json: { data: {} } }));
  await page.route(`**/api/v1/orders/${ORDER_ID}`, (route) =>
    route.fulfill({ json: { data: buildOrder({ status: "IN_PROGRESS", escrow: { id: "e", status: "FUNDED", trustlessContractId: "CC5T", fundedAt: SUBMITTED } }) } })
  );
  await page.route(`**/api/v1/orders/${ORDER_ID}/deliveries`, (route) => route.fulfill({ json: { data: [DELIVERY] } }));

  await page.goto(`/app/orders/${ORDER_ID}`);
  await expect(page.getByRole("article", { name: "Delivery #1" })).toBeVisible();

  await page.getByRole("tab", { name: "Files" }).click();
  await expect(page).toHaveURL(/tab=files/);
  await expect(page.getByText("Unlocks when you release the payment")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download kit.zip" })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("tab", { name: "Files" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Files" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Activity" })).toBeFocused();
  await expect(page.getByText("Payment locked in escrow")).toBeVisible();
});
