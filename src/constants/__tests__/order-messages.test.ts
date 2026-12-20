import { describe, expect, it } from "vitest";
import * as messages from "@/constants/order-messages";

describe("order messages", () => {
  it("never describe money as a balance held by the platform", () => {
    expect(JSON.stringify(messages)).not.toMatch(/balance/i);
  });

  it("say a refund goes back to the wallet", () => {
    expect(messages.ORDER_ACTION_MESSAGES.requestRefund.success).toBe(
      "Refund requested. The funds go back to your wallet once it is confirmed on-chain."
    );
  });
});
