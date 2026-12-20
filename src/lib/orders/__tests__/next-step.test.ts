import { describe, expect, it } from "vitest";
import { resolveNextStep, type NextStep } from "@/lib/orders/next-step";
import type { Order, OrderStatus } from "@/types/order.types";

const order = (status: OrderStatus, extra: Partial<Order> = {}) => ({ status, ...extra }) as Order;
const openDispute = { id: "dsp_1", status: "OPEN", openedBy: "BUYER", responseDueAt: "2026-12-04T00:00:00Z" } as const;

/** status, extra fields, action, client's banner, freelancer's banner */
const CASES: [OrderStatus, Partial<Order>, NextStep["actionCode"], NextStep["banner"], NextStep["banner"]][] = [
  ["ORDER_CREATED", {}, "PAY", "your-turn", "waiting"],
  ["FUNDS_RESERVED", {}, "PAY", "your-turn", "waiting"],
  ["ESCROW_CREATING", {}, "FINISH_FUNDING", "your-turn", "waiting"],
  ["ESCROW_FUNDING", {}, "FINISH_FUNDING", "your-turn", "waiting"],
  ["ESCROW_FUNDED", {}, "DELIVER", "waiting", "your-turn"],
  ["IN_PROGRESS", {}, "DELIVER", "waiting", "your-turn"],
  ["IN_PROGRESS", { metadata: { completedBySeller: true } }, "REVIEW_DELIVERY", "your-turn", "waiting"],
  ["DELIVERED", {}, "REVIEW_DELIVERY", "your-turn", "waiting"],
  ["DELIVERED", { claimable: true }, "CLAIM_PAYMENT", "waiting", "your-turn"],
  ["REVISION_REQUESTED", {}, "SUBMIT_REVISION", "waiting", "your-turn"],
  ["DISPUTED", { dispute: openDispute }, "RESPOND_DISPUTE", "waiting", "danger"],
  ["DISPUTED", { dispute: { ...openDispute, openedBy: "SELLER" } }, "RESPOND_DISPUTE", "danger", "waiting"],
  ["DISPUTED", { dispute: { ...openDispute, respondentFirstActivityAt: "2026-12-02T00:00:00Z" } }, "AWAIT_ARBITER", "waiting", "waiting"],
  ["DISPUTED", {}, "AWAIT_ARBITER", "waiting", "waiting"],
  ["RELEASE_REQUESTED", {}, "NONE", "waiting", "waiting"],
  ["REFUND_REQUESTED", {}, "NONE", "waiting", "waiting"],
  ["RELEASED", {}, "NONE", "info", "info"],
  ["COMPLETED", {}, "NONE", "info", "info"],
  ["REFUNDED", {}, "NONE", "info", "info"],
  ["CANCELLED", {}, "NONE", "info", "info"],
  ["EXPIRED", {}, "NONE", "info", "info"],
  ["CLOSED", {}, "NONE", "info", "info"],
];

describe("resolveNextStep without nextActor", () => {
  it.each(CASES)("%s %j → %s", (status, extra, action, client, freelancer) => {
    expect(resolveNextStep(order(status, extra), "buyer")).toMatchObject({ banner: client, actionCode: action });
    expect(resolveNextStep(order(status, extra), "seller")).toMatchObject({ banner: freelancer, actionCode: action });
  });

  it.each([
    ["ORDER_CREATED", { paymentDueAt: "d1" }, "payment"],
    ["IN_PROGRESS", { deliveryDueAt: "d1", revisionDueAt: "other" }, "delivery"],
    ["REVISION_REQUESTED", { revisionDueAt: "d1", deliveryDueAt: "other" }, "delivery"],
    ["DELIVERED", { reviewEndsAt: "d1" }, "review"],
    ["DISPUTED", { dispute: { ...openDispute, responseDueAt: "d1" } }, "response"],
  ] as const)("takes the deadline of %s", (status, extra, kind) => {
    expect(resolveNextStep(order(status, extra), "buyer")).toMatchObject({ deadlineAt: "d1", deadlineKind: kind });
  });

  it("has no deadline when the API sends none", () => {
    expect(resolveNextStep(order("IN_PROGRESS"), "seller").deadlineAt).toBeNull();
  });
});

describe("resolveNextStep with nextActor", () => {
  const fromApi = (nextActor: Order["nextActor"], nextAction: Order["nextAction"], status: OrderStatus, at: string | null = null) =>
    order(status, { nextActor, nextAction, nextActionDueAt: at });

  it("believes the API over the status", () => {
    const step = resolveNextStep(fromApi("SELLER", "CLAIM_PAYMENT", "DELIVERED"), "seller");
    expect(step).toMatchObject({ banner: "your-turn", actionCode: "CLAIM_PAYMENT" });
  });

  it("uses the deadline the API chose", () => {
    const step = resolveNextStep(fromApi("BUYER", "REVIEW_DELIVERY", "DELIVERED", "d9"), "buyer");
    expect(step).toMatchObject({ deadlineAt: "d9", deadlineKind: "review" });
  });

  it("lets the client cancel a late delivery while the freelancer can still deliver", () => {
    const late = fromApi("BUYER", "REQUEST_LATE_REFUND", "IN_PROGRESS");
    expect(resolveNextStep(late, "buyer")).toMatchObject({ banner: "your-turn", actionCode: "REQUEST_LATE_REFUND" });
    expect(resolveNextStep(late, "seller")).toMatchObject({ banner: "danger", actionCode: "DELIVER" });
  });

  it("shows a payout to sign to the freelancer, and a finished order to the client", () => {
    const paid = fromApi("SELLER", "SIGN_PAYOUT", "COMPLETED");
    expect(resolveNextStep(paid, "seller")).toMatchObject({ banner: "your-turn", actionCode: "SIGN_PAYOUT" });
    expect(resolveNextStep(paid, "buyer")).toMatchObject({ banner: "info", actionCode: "NONE" });
  });

  it("never asks somebody outside the order to act", () => {
    expect(resolveNextStep(fromApi("BUYER", "PAY", "ORDER_CREATED"), null).banner).toBe("waiting");
  });
});
