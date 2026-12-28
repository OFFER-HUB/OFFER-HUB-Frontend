import { test, expect } from "@playwright/test";
import {
  ORDER_ID,
  buildOrder,
  mockOrderApi,
  seedSignedInSession,
  seedWalletConfig,
} from "./fixtures";

const FUTURE_EXPIRY = Date.now() + 4 * 60 * 1000;
const PAST_EXPIRY = Date.now() - 1000;
const FAKE_XDR = "AAAAAgAAAABTest...";

async function openReleaseFundsModal(page: import("@playwright/test").Page) {
  await page.goto(`/app/orders/${ORDER_ID}`);
  await page.getByRole("button", { name: /^Approve & release \$/ }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
}

test.describe("D2.1 client-side signing — Release Funds", () => {
  test("clicking Release Funds opens the signing flow and waits for the wallet", async ({ page }) => {
    await seedSignedInSession(page);
    // Slow enough for the transient "awaiting_signature" state to be reliably observable.
    await seedWalletConfig(page, { signTransactionDelayMs: 1500 });
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY },
    });

    await openReleaseFundsModal(page);

    const dialog = page.getByRole("dialog", { name: "Approve & release" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Confirm in E2E Test Wallet")).toBeVisible();
  });

  test("simulated wallet approval completes the flow and the order status updates", async ({ page }) => {
    await seedSignedInSession(page);
    await seedWalletConfig(page, {}); // default: approve, no delay
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY },
    });

    await openReleaseFundsModal(page);

    const dialog = page.getByRole("dialog", { name: "Approve & release" });
    await expect(dialog.getByText("Payment released")).toBeVisible();
    await dialog.getByRole("button", { name: "Done" }).click();

    // The RELEASED label of the status map — the order was refetched after release.
    await expect(page.getByText("Releasing", { exact: true })).toBeVisible();
  });

  test("simulated wallet rejection shows an error state with a retry option", async ({ page }) => {
    await seedSignedInSession(page);
    await seedWalletConfig(page, { signTransactionBehavior: "reject" });
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY },
    });

    await openReleaseFundsModal(page);

    const dialog = page.getByRole("dialog", { name: "Approve & release" });
    await expect(dialog.getByText("You rejected the request in your wallet")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Retry step 2" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeVisible();
  });

  test("an already-expired XDR shows the expiry message with a retry option", async ({ page }) => {
    await seedSignedInSession(page);
    await seedWalletConfig(page, {});
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: PAST_EXPIRY },
    });

    await openReleaseFundsModal(page);

    const dialog = page.getByRole("dialog", { name: "Approve & release" });
    await expect(dialog.getByText("The request expired")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Retry step 2" })).toBeVisible();
  });

  test("no wallet connected in this browser session shows WalletConnectModal before any signing starts", async ({ page }) => {
    await seedSignedInSession(page, { swkConnected: false });
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY },
    });

    let prepareCalled = false;
    await page.route("**/api/v1/orders/**/resolution/release/prepare", (route) => {
      prepareCalled = true;
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY } }),
      });
    });

    await openReleaseFundsModal(page);

    // The account has a wallet linked, but this browser has no live wallet
    // session: the modal must ask to reconnect (with the wallet list), not
    // claim "Wallet connected" with a Done button that signs nothing.
    const walletModal = page.getByRole("dialog", { name: "Reconnect your wallet" });
    await expect(walletModal).toBeVisible();
    await expect(walletModal.getByRole("button", { name: "Done" })).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Approve & release" })).toHaveCount(0);
    expect(prepareCalled).toBe(false);
  });

  test("cancelling a dispute keeps what the client wrote", async ({ page }) => {
    await seedSignedInSession(page);
    await seedWalletConfig(page, { signTransactionBehavior: "reject" });
    await mockOrderApi(page, {
      order: buildOrder(),
      releasePrepare: { step: "release", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY },
    });
    await page.route("**/api/v1/orders/**/resolution/dispute/prepare", (route) =>
      route.fulfill({ json: { data: { step: "dispute", signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY } } })
    );
    const text = "Two of the agreed pages are missing.";

    await page.goto(`/app/orders/${ORDER_ID}`);
    await page.getByRole("button", { name: "Open a dispute" }).click();
    await page.getByPlaceholder(/describe the issue/).fill(text);
    await page.locator("form").getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Confirm & Open Dispute" }).click();

    const dialog = page.getByRole("dialog", { name: "Open a dispute" });
    await expect(dialog.getByText("Your dispute details are saved.")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await page.getByRole("button", { name: "Open a dispute" }).click();
    await expect(page.getByPlaceholder(/describe the issue/)).toHaveValue(text);
  });
});

test.describe("orders paid in milestones (#748)", () => {
  const milestone = (milestoneRef: string, title: string, status: "OPEN" | "COMPLETED" | "RELEASED", onChainIndex: number) => ({
    id: `mil_${milestoneRef}`,
    orderId: ORDER_ID,
    milestoneRef,
    title,
    description: "",
    amount: "200.00",
    status,
    onChainIndex,
  });
  const order = buildOrder({
    amount: "600.00",
    nextActionMilestoneRef: "m2",
    milestones: [milestone("m1", "Wireframes", "RELEASED", 0), milestone("m2", "Final designs", "COMPLETED", 1), milestone("m3", "Hand-off", "OPEN", 2)],
  });

  test("the client releases the current milestone and the modal names it", async ({ page }) => {
    await seedSignedInSession(page);
    await seedWalletConfig(page, { signTransactionDelayMs: 1500 });
    await mockOrderApi(page, { order, releasePrepare: { step: null, signer: null, unsignedXdr: null, expiresAt: null } });
    const steps = ["approve_milestone", "release"];
    await page.route("**/api/v1/orders/**/resolution/milestones/m2/release/prepare", (route) =>
      route.fulfill({ json: { data: { step: steps[0], signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: FUTURE_EXPIRY, milestoneRef: "m2", milestoneIndex: 1 } } })
    );
    const submitted: Array<{ operation: string; milestoneRef?: string }> = [];
    await page.route("**/api/v1/orders/**/escrow/submit", (route) => {
      submitted.push(route.request().postDataJSON());
      steps.shift();
      return route.fulfill({ json: { data: { transactionHash: `e2e-tx-${submitted.length}`, order } } });
    });

    await openReleaseFundsModal(page);

    const dialog = page.getByRole("dialog", { name: "Approve & release" });
    await expect(dialog.getByText("Confirm in E2E Test Wallet")).toBeVisible();
    await expect(dialog.getByText("Milestone 2 of 3")).toBeVisible();
    await expect(dialog.getByText("Payment released")).toBeVisible({ timeout: 10_000 });
    expect(submitted).toEqual([
      expect.objectContaining({ operation: "release", milestoneRef: "m2" }),
      expect.objectContaining({ operation: "release", milestoneRef: "m2" }),
    ]);
  });
});
