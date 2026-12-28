import { describe, expect, it } from "vitest";
import { checkoutReadiness, type CheckoutReadinessInput } from "@/lib/checkout/readiness";

const ACCOUNT = "GACCOUNT";
const balances = (usdc: string, hasTrustline = true) => ({
  xlm: { code: "XLM", balance: "10.0000000", hasTrustline: true },
  usdc: { code: "USDC", balance: usdc, hasTrustline },
});
const input = (over: Partial<CheckoutReadinessInput> = {}): CheckoutReadinessInput => ({
  connectedAddress: ACCOUNT,
  accountAddress: ACCOUNT,
  balances: balances("500.0000000"),
  isUnfunded: false,
  amount: "280.00",
  ...over,
});

describe("checkoutReadiness", () => {
  it("is ready when the account's wallet is connected and holds enough USDC", () => {
    expect(checkoutReadiness(input())).toEqual({ status: "ready", issues: [], usdcBalance: "500.0000000" });
  });

  it("an exact balance is enough", () => {
    expect(checkoutReadiness(input({ balances: balances("280.0000000") })).status).toBe("ready");
  });

  it("asks to connect, or to switch to the account's wallet", () => {
    expect(checkoutReadiness(input({ connectedAddress: null })).issues).toEqual(["WALLET_NOT_CONNECTED"]);
    expect(checkoutReadiness(input({ connectedAddress: "GOTHER" })).issues).toEqual(["WRONG_WALLET"]);
  });

  it("an account that doesn't exist on Stellar needs XLM first", () => {
    expect(checkoutReadiness(input({ isUnfunded: true, balances: balances("0", false) })).issues).toEqual(["ACCOUNT_NOT_ACTIVATED"]);
  });

  it("needs USDC enabled, then enough of it", () => {
    expect(checkoutReadiness(input({ balances: balances("0", false) })).issues).toEqual(["NO_USDC_TRUSTLINE"]);
    expect(checkoutReadiness(input({ balances: balances("279.9900000") }))).toEqual({
      status: "blocked",
      issues: ["INSUFFICIENT_USDC"],
      usdcBalance: "279.9900000",
    });
  });

  it("lets the client pay when Stellar RPC can't be read, unless the wallet itself is wrong", () => {
    expect(checkoutReadiness(input({ balances: null, checkFailed: true })).status).toBe("unverified");
    expect(checkoutReadiness(input({ balances: null, checkFailed: true, connectedAddress: null })).status).toBe("blocked");
  });

  it("keeps checking until the balances arrive, still naming a wallet problem", () => {
    expect(checkoutReadiness(input({ balances: null, connectedAddress: null }))).toEqual({
      status: "checking",
      issues: ["WALLET_NOT_CONNECTED"],
      usdcBalance: null,
    });
  });
});
