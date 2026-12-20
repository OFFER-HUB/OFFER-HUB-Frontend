import { expect, test, type Page } from "@playwright/test";
import type { Order, OrderStatus } from "../../src/types/order.types";
import {
  BUYER_USER,
  ORDER_ID,
  SELLER_ID,
  buildOrder,
  mockOrderApi,
  seedSignedInSession,
  seedWalletConfig,
} from "../fixtures";

/**
 * Screenshots of the order, signing, payout, KYC, bank and settings screens, to compare a
 * styling change with `main`. Rendering differs per machine, so the images are not committed
 * and CI skips this. See e2e/README.md.
 */
test.skip(!process.env.VISUAL, "Run with VISUAL=1");

const D = "2026-01-05T00:00:00.000Z";
const SELLER_USER = { ...BUYER_USER, id: SELLER_ID, username: "e2e_seller", type: "SELLER" as const };
const FAKE_XDR = "AAAAAgAAAABTest...";

const FILES = [
  { id: "f1", name: "wireframe.pdf", size: 120_000, mimeType: "application/pdf", uploadedBy: BUYER_USER.id, uploaderRole: "buyer" as const, category: "reference" as const, note: "Use this layout", createdAt: D },
  { id: "f2", name: "landing-final.zip", size: 4_200_000, mimeType: "application/zip", uploadedBy: SELLER_ID, uploaderRole: "seller" as const, category: "final" as const, createdAt: D },
];

function order(status: OrderStatus, delivered = false): Order {
  return buildOrder({
    status,
    seller: { id: SELLER_ID, username: "e2e_seller" },
    escrow: status === "ORDER_CREATED" ? undefined : { id: "esc_1", status: status === "COMPLETED" ? "RELEASED" : "FUNDED", trustlessContractId: "CC5TESTCONTRACTADDRESS000000000000000000000000000000000AB" },
    metadata: { completedBySeller: delivered, attachments: FILES },
  });
}

async function api(page: Page, path: string, data: unknown): Promise<void> {
  await page.route(`**/api/v1${path}`, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) })
  );
}

async function openOrder(
  page: Page,
  data: Order,
  role: "buyer" | "seller",
  wallet = {},
  releaseStep: "approve_milestone" | "release" = "release"
): Promise<void> {
  await seedSignedInSession(page, role === "seller" ? { user: SELLER_USER } : {});
  await seedWalletConfig(page, wallet);
  await mockOrderApi(page, {
    order: data,
    releasePrepare: { step: releaseStep, signer: "buyer", unsignedXdr: FAKE_XDR, expiresAt: Date.now() + 240_000 },
  });
  await api(page, "/chat/conversations*", []);
  await api(page, "/notifications*", []);
  await api(page, `/orders/${ORDER_ID}/payout`, {
    id: "pay_1", userId: SELLER_ID, orderId: ORDER_ID, bankAccountId: "bank_1", blindpayPayoutId: null, corridor: "MX/SPEI_BITSO",
    status: "FAILED", usdcAmount: "236.75", fiatAmount: null, fiatCurrency: "MXN", exchangeRate: null, failureReason: "The bank rejected the transfer.", createdAt: D, updatedAt: D,
  });
  await page.goto(`/app/orders/${ORDER_ID}`);
  await page.getByRole("heading", { name: data.title }).waitFor();
}

async function openSettings(page: Page, path = "", kyc: unknown = null): Promise<void> {
  await seedSignedInSession(page, { user: SELLER_USER });
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {} }) })
  );
  await api(page, "/chat/conversations*", []);
  await api(page, "/notifications*", []);
  await api(page, "/users/me/kyc", kyc);
  await api(page, "/users/me/bank-accounts", [
    { id: "bank_1", userId: SELLER_ID, country: "MX", rail: "SPEI_BITSO", accountNumberMasked: "****5678", bankName: "BBVA", holderName: "Leo Paz", blindpayBankAccountId: "ba_1", isDefault: true, createdAt: D, updatedAt: D },
    { id: "bank_2", userId: SELLER_ID, country: "BR", rail: "PIX", accountNumberMasked: "****1234", bankName: "Nubank", holderName: "Leo Paz", blindpayBankAccountId: "ba_2", isDefault: false, createdAt: D, updatedAt: D },
  ]);
  await api(page, "/wallet/wallets", [
    { id: "w1", publicKey: BUYER_USER.wallet.publicKey, type: "EXTERNAL", provider: "FREIGHTER", isPrimary: true, isActive: true, createdAt: D },
    { id: "w2", publicKey: "GDUMMYWALLET000000000000000000000000000000000000000000AB", type: "EXTERNAL", provider: "LOBSTR", isPrimary: false, isActive: true, createdAt: D },
  ]);
  await api(page, "/auth/sessions", [
    { id: "s1", deviceInfo: "Desktop · Chrome · macOS", ipAddress: "10.0.0.1", lastActivity: D, isCurrent: true },
    { id: "s2", deviceInfo: "Mobile · Safari · iOS", ipAddress: "10.0.0.2", lastActivity: D, isCurrent: false },
  ]);
  await page.goto(`/app/settings${path}`);
  await page.getByRole("heading").first().waitFor();
}

const KYC_DONE = { id: "kyc_1", userId: SELLER_ID, country: "MX", taxIdMasked: "****1234", blindpayReceiverId: "re_1", blindpayTosId: "tos_1", status: "approved", kycStatus: "approved" };

const FEES = {
  minOrderAmount: "10.55", payoutMinUsd: 10, payoutMaxUsd: 2500,
  breakdown: { currency: "USDC", gross: "250.00", platformFeePercent: 5, trustlessWorkFeePercent: 0.3, platformFee: "12.50", trustlessWorkFee: "0.75", totalFees: "13.25", netReceived: "236.75", payoutAmount: "236.75", payoutInRange: true },
};

async function startRelease(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^Approve & release \$/ }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
}

const SCREENS: Record<string, (page: Page) => Promise<void>> = {
  "orders-list": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer");
    await api(page, "/orders?*", { data: [order("DELIVERED", true), { ...order("IN_PROGRESS"), id: "ord_e2e_second" }] });
    await page.goto("/app/orders");
    await page.getByRole("heading", { name: "Landing page redesign" }).first().waitFor();
  },
  "order-created-client": (page) => openOrder(page, order("ORDER_CREATED"), "buyer"),
  "order-in-progress-client": (page) => openOrder(page, order("IN_PROGRESS"), "buyer"),
  "order-delivered-client": (page) => openOrder(page, order("DELIVERED", true), "buyer"),
  "order-created-freelancer": (page) => openOrder(page, order("ORDER_CREATED"), "seller"),
  "order-in-progress-freelancer": (page) => openOrder(page, order("IN_PROGRESS"), "seller"),
  "order-delivered-freelancer": (page) => openOrder(page, order("DELIVERED", true), "seller"),
  "order-payout-failed": async (page) => {
    await openOrder(page, order("COMPLETED", true), "seller");
    await page.getByRole("button", { name: "Retry Payout" }).waitFor();
  },
  "release-modal": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer");
    await page.getByRole("button", { name: /^Approve & release \$/ }).click();
  },
  "dispute-modal": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer");
    await page.getByRole("button", { name: "Open a dispute" }).click();
  },
  "dispute-warning": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer");
    await api(page, "/fees/quote?*", FEES);
    await page.getByRole("button", { name: "Open a dispute" }).click();
    await page.getByPlaceholder(/describe the issue/).fill("The delivery is missing two of the agreed pages.");
    await page.locator("form").getByRole("button", { name: "Continue" }).click();
    await page.getByText("Important Warning").waitFor();
  },
  "refund-modal": async (page) => {
    await openOrder(page, order("IN_PROGRESS"), "buyer");
    await page.getByRole("button", { name: "Request a refund" }).click();
    await page.getByLabel("Reason for refund").waitFor();
  },
  "signing-step-1": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer", { signTransactionDelayMs: 60_000 }, "approve_milestone");
    await startRelease(page);
    await page.getByText("Step 1 of 2").waitFor();
  },
  "signing-confirmed": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer");
    await startRelease(page);
    await page.getByRole("dialog").getByText("Payment released").waitFor();
  },
  "signing-rejected": async (page) => {
    await openOrder(page, order("DELIVERED", true), "buyer", { signTransactionBehavior: "reject" });
    await startRelease(page);
    await page.getByRole("button", { name: "Retry step 2" }).waitFor();
  },
  settings: async (page) => {
    await openSettings(page, "", KYC_DONE);
    await page.getByText("BBVA").waitFor();
  },
  "kyc-form": async (page) => {
    await openSettings(page);
    await page.getByRole("button", { name: "Complete KYC" }).click();
  },
  "bank-form": async (page) => {
    await openSettings(page, "", KYC_DONE);
    await page.getByRole("button", { name: "Add new account" }).click();
  },
  "settings-preferences": (page) => openSettings(page, "/preferences"),
  "settings-security": (page) => openSettings(page, "/security"),
  "settings-sessions": (page) => openSettings(page, "/sessions"),
  "delete-account": async (page) => {
    await openSettings(page, "/account");
    await page.getByRole("button", { name: /delete/i }).first().click();
  },
};

const VIEWPORTS = { desktop: { width: 1280, height: 1500 }, "390": { width: 390, height: 2200 } };

for (const [name, open] of Object.entries(SCREENS)) {
  for (const [size, viewport] of Object.entries(VIEWPORTS)) {
    test(`${name} ${size}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await open(page);
      await page.addStyleTag({ content: "nextjs-portal{display:none}" });
      await page.mouse.move(0, 0);
      // Dialogs fade in; a spinner or pulse never ends, so only wait for the ones that do
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map((animation) => animation.finished.catch(() => undefined))
        )
      );
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, "horizontal overflow").toBeLessThanOrEqual(0);
      for (const theme of ["light", "dark"]) {
        await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), theme === "dark");
        await expect.soft(page).toHaveScreenshot(`${name}-${size}-${theme}.png`, { animations: "disabled" });
      }
    });
  }
}
