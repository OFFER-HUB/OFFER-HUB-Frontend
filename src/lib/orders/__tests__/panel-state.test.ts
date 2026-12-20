import { describe, expect, it } from "vitest";
import { hasDelivery, isFundingStalled, toPanelState } from "@/lib/orders/panel-state";
import type { Order, OrderStatus } from "@/types/order.types";

const order = (overrides: Partial<Order>): Order => ({ milestones: [], ...overrides }) as Order;

describe("toPanelState", () => {
  it.each<[OrderStatus, string]>([
    ["ORDER_CREATED", "AWAITING_PAYMENT"],
    ["FUNDS_RESERVED", "AWAITING_PAYMENT"],
    ["ESCROW_CREATING", "SECURING_FUNDS"],
    ["ESCROW_FUNDING", "SECURING_FUNDS"],
    ["ESCROW_FUNDED", "IN_PROGRESS"],
    ["IN_PROGRESS", "IN_PROGRESS"],
    ["DELIVERED", "IN_REVIEW"],
    ["REVISION_REQUESTED", "CHANGES_REQUESTED"],
    ["RELEASE_REQUESTED", "RELEASING"],
    ["REFUND_REQUESTED", "REFUNDING"],
    ["DISPUTED", "IN_DISPUTE"],
    ["RELEASED", "COMPLETED"],
    ["COMPLETED", "COMPLETED"],
    ["CLOSED", "COMPLETED"],
    ["REFUNDED", "REFUNDED"],
    ["CANCELLED", "CANCELLED"],
    ["EXPIRED", "EXPIRED"],
  ])("%s shows %s", (status, state) => {
    expect(toPanelState(order({ status }))).toBe(state);
  });

  it.each<[string, Partial<Order>, string]>([
    ["late work", { status: "IN_PROGRESS", late: true }, "LATE"],
    ["late work, just funded", { status: "ESCROW_FUNDED", late: true }, "LATE"],
    ["a late order in dispute", { status: "DISPUTED", late: true }, "IN_DISPUTE"],
    ["a claimable delivery", { status: "DELIVERED", claimable: true }, "READY_TO_CLAIM"],
    ["a claimable flag left on a dispute", { status: "DISPUTED", claimable: true }, "IN_DISPUTE"],
    ["work an older API only flagged as delivered", { status: "IN_PROGRESS", metadata: { completedBySeller: true } }, "IN_REVIEW"],
    ["the same when it was late", { status: "IN_PROGRESS", late: true, metadata: { completedBySeller: true } }, "IN_REVIEW"],
    ["an old order closed with a refund", { status: "CLOSED", escrow: { id: "e", status: "REFUNDED" } }, "REFUNDED"],
  ])("%s", (_name, overrides, state) => {
    expect(toPanelState(order(overrides))).toBe(state);
  });

  it("has no panel for a status it does not know", () => {
    expect(toPanelState(order({ status: "NEW_STATUS" as OrderStatus }))).toBeNull();
  });
});

describe("isFundingStalled", () => {
  const now = new Date("2026-11-25T10:00:00Z");
  const funding = (minutes: number, extra: Partial<Order> = {}) =>
    order({ status: "ESCROW_FUNDING", updatedAt: new Date(now.getTime() - minutes * 60_000).toISOString(), ...extra });

  it("trusts the API", () => {
    expect(isFundingStalled(funding(1, { fundingStalled: true }), now)).toBe(true);
    expect(isFundingStalled(funding(60, { fundingStalled: false }), now)).toBe(false);
  });

  it("counts 15 minutes when the API does not say", () => {
    expect(isFundingStalled(funding(14), now)).toBe(false);
    expect(isFundingStalled(funding(16), now)).toBe(true);
  });

  it("is only about funding", () => {
    expect(isFundingStalled(funding(60, { status: "IN_PROGRESS", fundingStalled: true }), now)).toBe(false);
  });
});

it("hasDelivery is true after any delivery, even with changes requested", () => {
  expect(hasDelivery(order({ status: "IN_PROGRESS" }))).toBe(false);
  expect(hasDelivery(order({ status: "DELIVERED" }))).toBe(true);
  expect(hasDelivery(order({ status: "REVISION_REQUESTED" }))).toBe(true);
  expect(hasDelivery(order({ status: "IN_PROGRESS", metadata: { completedBySeller: true } }))).toBe(true);
  expect(
    hasDelivery(order({ status: "IN_PROGRESS", milestones: [{ status: "COMPLETED" }] as Order["milestones"] }))
  ).toBe(true);
});
