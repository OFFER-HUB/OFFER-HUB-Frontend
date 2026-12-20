import { describe, expect, it } from "vitest";
import { buildOrderActivity } from "@/lib/orders/activity";
import type { Delivery } from "@/types/delivery.types";
import type { Order } from "@/types/order.types";

const day = (n: number): string => `2026-11-${String(n).padStart(2, "0")}T12:00:00.000Z`;
const delivery = (number: number, rest: Partial<Delivery>): Delivery => ({
  id: `dlv_${number}`,
  number,
  status: "SUBMITTED",
  note: "",
  submittedAt: day(10 + number),
  decidedAt: null,
  items: [{ id: `dli_${number}`, kind: "FINAL", name: "kit.zip", mimeType: null, size: 1, sha256: "9f2c", locked: true }],
  criteria: [],
  ...rest,
});
const order = (rest: Partial<Order> = {}): Order =>
  ({
    status: "IN_PROGRESS",
    createdAt: day(1),
    updatedAt: day(28),
    escrow: { id: "e", status: "FUNDED", trustlessContractId: "CC5T", fundedAt: day(2) },
    scope: { revisionsIncluded: 2 },
    ...rest,
  }) as Order;

describe("buildOrderActivity", () => {
  it("tells the whole story, newest first", () => {
    const deliveries = [
      delivery(3, { status: "APPROVED", decidedAt: day(18), submittedAt: day(17) }),
      delivery(2, { status: "CHANGES_REQUESTED", decidedAt: day(16), submittedAt: day(15) }),
      delivery(1, { status: "CHANGES_REQUESTED", decidedAt: day(12) }),
    ];
    const events = buildOrderActivity(
      order({
        escrow: { id: "e", status: "RELEASED", fundedAt: day(2), releasedAt: day(19) },
        metadata: { notes: [{ id: "n", message: "Use the new logo", authorId: "b", authorRole: "buyer", createdAt: day(5) }] },
      }),
      deliveries
    );
    expect(events.map((e) => e.title)).toEqual([
      "Payment released",
      "Delivery #3 approved",
      "Delivery #3 submitted",
      "Changes requested (round 2 of 2)",
      "Delivery #2 submitted",
      "Changes requested (round 1 of 2)",
      "Delivery #1 submitted",
      "Note",
      "Payment locked in escrow",
      "Order agreed",
    ]);
  });

  it("has the contract on the payment and the fingerprint on the delivery", () => {
    const events = buildOrderActivity(order(), [delivery(1, {})]);
    const funded = events.find((e) => e.kind === "funded");
    expect(funded?.code).toEqual({ label: "Contract", value: "CC5T" });
    expect(funded?.link?.href).toMatch(/\/contract\/CC5T$/);
    expect(events.find((e) => e.kind === "delivery")?.code).toEqual({ label: "sha256", value: "9f2c" });
  });

  it("shows a dispute once its date is known, with who opened it", () => {
    const disputed = order({ status: "DISPUTED", dispute: { id: "d", status: "OPEN", openedBy: "SELLER" } });
    expect(buildOrderActivity(disputed, []).some((e) => e.kind === "dispute_opened")).toBe(false);
    expect(buildOrderActivity(disputed, [], day(20))[0]).toMatchObject({ kind: "dispute_opened", actor: "seller" });
  });

  it.each<[string, Partial<Order>, string]>([
    ["expired", { status: "EXPIRED", paymentDueAt: day(4), escrow: undefined }, "The time to pay ran out"],
    ["cancelled", { status: "CANCELLED", escrow: undefined }, "Order cancelled"],
    ["refunded", { status: "REFUNDED", escrow: { id: "e", status: "REFUNDED", fundedAt: day(2), refundedAt: day(9) } }, "Payment refunded"],
    ["delivered before deliveries had a record", { deliveredAt: day(8) }, "Work delivered"],
  ])("%s", (_name, rest, title) => {
    expect(buildOrderActivity(order(rest), [])[0].title).toBe(title);
  });

  it("a claim by the freelancer", () => {
    const [event] = buildOrderActivity(order(), [delivery(1, { status: "AUTO_APPROVED", decidedAt: day(20) })]);
    expect(event).toMatchObject({ kind: "claimed", actor: "seller" });
  });
});
