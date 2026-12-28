/** The one-screen checkout of an order (H-06). */
export const CHECKOUT_COPY = {
  summaryLabel: "Payment summary",
  orderPrice: "Order price",
  fees: "Fees (paid from the freelancer's share)",
  feeValue: (platform: string, contract: string) => `${platform} platform · ${contract} contract`,
  receives: (name: string) => `${name} receives`,
  payBy: "Pay by",
  timeLeft: (label: string) => `${label} left`,
  readinessLabel: "Your wallet",
  checking: "Checking your wallet…",
  ready: "Your wallet is ready.",
  unverified: "We couldn't check your wallet's balance. You can still pay; your wallet will refuse it if the funds aren't there.",
  issue: {
    WALLET_NOT_CONNECTED: { text: () => "Connect your wallet to pay.", fix: "Connect wallet" },
    WRONG_WALLET: {
      text: (address: string) => `Connect ${address}, the wallet linked to your account.`,
      fix: "Switch wallet",
    },
    ACCOUNT_NOT_ACTIVATED: {
      text: () => "Your wallet needs at least 1 XLM to be activated on Stellar.",
      fix: "How to add XLM",
    },
    NO_USDC_TRUSTLINE: { text: () => "Enable USDC in your wallet to pay.", fix: "Enable USDC" },
    INSUFFICIENT_USDC: {
      text: (needed: string, balance: string) => `You need ${needed}. Your wallet has ${balance}.`,
      fix: "Add USDC",
    },
  },
  enablingUsdc: "Confirm in your wallet…",
  enableFailed: "USDC wasn't enabled. Try again.",
  recheck: "Check again",
  /** Under the Pay button. */
  twoSteps: "You'll confirm 2 steps in your wallet.",
} as const;
