import { describe, expect, it } from "vitest";
import * as mapper from "@/lib/disputes/map-dispute";

const api: mapper.ApiDispute = {
  id: "dsp_1",
  orderId: "ord_1",
  openedBy: "BUYER",
  reason: "QUALITY_ISSUE",
  status: "OPEN",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  order: {
    id: "ord_1",
    buyerId: "usr_b",
    sellerId: "usr_s",
    buyer: { id: "usr_b", username: "ana" },
    seller: { id: "usr_s", firstName: "Leo", lastName: "Paz" },
  },
};

describe("dispute party names", () => {
  it("shows the other party's public name, not their id", () => {
    expect(mapper.mapApiDisputeToDispute(api, "usr_b").freelancerName).toBe("Leo Paz");
    expect(mapper.mapApiDisputeToDispute(api, "usr_s").clientName).toBe("ana");
  });
});
