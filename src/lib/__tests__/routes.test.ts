import { describe, expect, it } from "vitest";
import { jobRoute, orderRoute, proposalsRoute, requestRoute } from "@/lib/routes";

describe("routes (H-07)", () => {
  it("points at the exact page of each record", () => {
    expect(orderRoute("ord_abc")).toBe("/app/orders/ord_abc");
    expect(requestRoute("srq_abc")).toBe("/app/requests/srq_abc");
    expect(jobRoute("off_abc")).toBe("/app/client/offers/off_abc");
  });

  it("links My proposals with or without a proposal to highlight", () => {
    expect(proposalsRoute()).toBe("/app/freelancer/applications");
    expect(proposalsRoute("app_abc")).toBe("/app/freelancer/applications?highlight=app_abc");
  });

  it("encodes ids so they can't break the path or the query", () => {
    expect(proposalsRoute("a&b=c")).toBe("/app/freelancer/applications?highlight=a%26b%3Dc");
    expect(orderRoute("a/b")).toBe("/app/orders/a%2Fb");
  });
});
