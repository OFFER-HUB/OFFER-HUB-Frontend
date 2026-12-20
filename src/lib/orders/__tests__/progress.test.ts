import { describe, expect, it } from "vitest";
import { resolveOrderProgress } from "@/lib/orders/progress";
import type { Order, OrderStatus } from "@/types/order.types";

const SCOPE = { deliverables: [], acceptanceCriteria: [], revisionsIncluded: 2, reviewDays: 5, deliveryDays: 7, createdAt: "2026-01-01T00:00:00.000Z" };
const order = (status: OrderStatus, rest: Partial<Order> = {}): Order => ({ status, ...rest }) as Order;
const funded = { escrow: { id: "e", status: "FUNDED", fundedAt: "d" } };
const delivered = { ...funded, reviewEndsAt: "d" };
const inRevision = { ...funded, reviewEndsAt: null, revisionsUsed: 1, scope: SCOPE };

const FUNDING = [order("ORDER_CREATED"), order("ESCROW_CREATING"), order("ESCROW_FUNDING"), order("ESCROW_FUNDED", funded), order("IN_PROGRESS", funded)];
const DELIVERY = order("DELIVERED", delivered);

const PATHS: [string, Order[]][] = [
  ["paid", [...FUNDING, DELIVERY, order("RELEASE_REQUESTED", delivered), order("RELEASED", delivered), order("COMPLETED", delivered)]],
  ["disputed at work, refunded", [...FUNDING, order("DISPUTED", funded), order("REFUNDED", funded)]],
  ["refund agreed at work", [...FUNDING, order("REFUND_REQUESTED", funded), order("REFUNDED", funded)]],
  ["disputed after a delivery, paid", [...FUNDING, DELIVERY, order("DISPUTED", delivered), order("RELEASED", delivered)]],
  ["disputed after a delivery, refunded", [...FUNDING, DELIVERY, order("DISPUTED", delivered), order("REFUNDED", delivered)]],
  ["disputed during changes", [order("REVISION_REQUESTED", inRevision), order("DISPUTED", inRevision), order("REFUNDED", inRevision)]],
  ["changes delivered", [order("REVISION_REQUESTED", inRevision), order("DELIVERED", { ...inRevision, ...delivered }), order("COMPLETED", delivered)]],
  ["never paid", [order("ORDER_CREATED"), order("EXPIRED")]],
  ["cancelled before payment", [order("ORDER_CREATED"), order("CANCELLED")]],
  ["cancelled by agreement", [...FUNDING, order("CANCELLED", funded)]],
];

describe("resolveOrderProgress", () => {
  it.each(PATHS)("never goes back: %s", (_name, path) => {
    const steps = path.map((o) => resolveOrderProgress(o).index);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it("only a round of changes goes back, and says which round", () => {
    expect(resolveOrderProgress(order("REVISION_REQUESTED", inRevision))).toEqual({
      index: 2,
      marker: null,
      revision: { round: 1, allowed: 2 },
      isTerminal: false,
    });
    expect(resolveOrderProgress(order("REVISION_REQUESTED", { revisionsUsed: 1 })).revision).toBeNull();
    expect(resolveOrderProgress(order("DELIVERED", { ...inRevision, ...delivered })).revision).toBeNull();
  });

  it.each<[string, Order, number, string | null, boolean]>([
    ["securing the payment", order("ESCROW_FUNDING"), 0, "securing", false],
    ["dispute after a delivery", order("DISPUTED", delivered), 3, "dispute", false],
    ["dispute while working", order("DISPUTED", funded), 2, "dispute", false],
    ["dispute on old data without payment", order("DISPUTED"), 0, "dispute", false],
    ["refund while working", order("REFUNDED", funded), 2, "refunded", true],
    ["refund on old data without dates", order("REFUNDED"), 2, "refunded", true],
    ["expired", order("EXPIRED"), 0, "expired", true],
    ["paid", order("COMPLETED"), 5, null, true],
    ["old closed order that was refunded", order("CLOSED", { escrow: { id: "e", status: "REFUNDED" } }), 2, "refunded", true],
    ["old closed order that was paid", order("CLOSED"), 5, null, true],
    ["old delivery that kept the status", order("IN_PROGRESS", { metadata: { completedBySeller: true } }), 3, null, false],
    ["one of several milestones done", order("IN_PROGRESS", { milestones: [{ status: "COMPLETED" }] as Order["milestones"] }), 2, null, false],
    ["a status this app does not know", order("NEW_STATUS" as OrderStatus, funded), 2, null, false],
  ])("%s", (_name, o, index, marker, isTerminal) => {
    expect(resolveOrderProgress(o)).toMatchObject({ index, marker, isTerminal });
  });
});
