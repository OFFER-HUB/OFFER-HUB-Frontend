import { explorerUrl } from "@/lib/explorer";
import type { Delivery } from "@/types/delivery.types";
import type { Order } from "@/types/order.types";

export type ActivityKind =
  | "created"
  | "funded"
  | "delivery"
  | "changes_requested"
  | "approved"
  | "claimed"
  | "released"
  | "refunded"
  | "dispute_opened"
  | "cancelled"
  | "expired"
  | "note";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  at: string;
  /** Null when the order doesn't say who did it. */
  actor: "buyer" | "seller" | "platform" | null;
  title: string;
  detail?: string;
  /** A long value shown short, with a button that copies all of it. */
  code?: { label: string; value: string };
  link?: { label: string; href: string };
}

type Entry = Omit<ActivityEvent, "at"> & { at: string | null | undefined };

function deliveryEvents(order: Order, deliveries: Delivery[]): Entry[] {
  const rounds = order.scope?.revisionsIncluded;
  let round = 0;
  return [...deliveries]
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt))
    .flatMap((delivery): Entry[] => {
      const name = `Delivery #${delivery.number}`;
      const final = delivery.items.find((item) => item.kind === "FINAL");
      const submitted: Entry = {
        id: `${delivery.id}:submitted`,
        kind: "delivery",
        at: delivery.submittedAt,
        actor: "seller",
        title: `${name} submitted`,
        code: final?.sha256 ? { label: "sha256", value: final.sha256 } : undefined,
      };
      const decided = { id: `${delivery.id}:decided`, at: delivery.decidedAt };
      switch (delivery.status) {
        case "CHANGES_REQUESTED":
          round += 1;
          return [
            submitted,
            { ...decided, kind: "changes_requested", actor: "buyer", title: `Changes requested (round ${round}${rounds ? ` of ${rounds}` : ""})` },
          ];
        case "APPROVED":
          return [submitted, { ...decided, kind: "approved", actor: "buyer", title: `${name} approved` }];
        case "AUTO_APPROVED":
          return [submitted, { ...decided, kind: "claimed", actor: "seller", title: "Claimed after the review time ended" }];
        default:
          return [submitted];
      }
    });
}

/**
 * What happened on the order, newest first, built from the dates the API
 * already sends. The API has no activity endpoint: when it does, this is the
 * only piece to replace.
 */
export function buildOrderActivity(order: Order, deliveries: Delivery[], disputeOpenedAt: string | null = null): ActivityEvent[] {
  const { escrow, dispute } = order;
  const contractId = escrow?.trustlessContractId;
  const entries: Entry[] = [
    { id: "created", kind: "created", at: order.createdAt, actor: null, title: "Order agreed" },
    {
      id: "funded",
      kind: "funded",
      at: escrow?.fundedAt,
      actor: "buyer",
      title: "Payment locked in escrow",
      code: contractId ? { label: "Contract", value: contractId } : undefined,
      link: contractId ? { label: "View on Stellar", href: explorerUrl("contract", contractId) } : undefined,
    },
    ...deliveryEvents(order, deliveries),
    // Delivered before deliveries had their own record
    ...(deliveries.length === 0
      ? [{ id: "delivered", kind: "delivery", at: order.deliveredAt, actor: "seller", title: "Work delivered" } as const]
      : []),
    {
      id: "dispute",
      kind: "dispute_opened",
      at: dispute && disputeOpenedAt,
      actor: dispute?.openedBy === "SELLER" ? "seller" : "buyer",
      title: "Dispute opened",
    },
    { id: "released", kind: "released", at: escrow?.releasedAt, actor: null, title: "Payment released" },
    { id: "refunded", kind: "refunded", at: escrow?.refundedAt, actor: null, title: "Payment refunded" },
    { id: "expired", kind: "expired", at: order.status === "EXPIRED" ? (order.paymentDueAt ?? order.updatedAt) : null, actor: "platform", title: "The time to pay ran out" },
    { id: "cancelled", kind: "cancelled", at: order.status === "CANCELLED" ? order.updatedAt : null, actor: null, title: "Order cancelled" },
    ...(order.metadata?.notes ?? []).map(
      (note): Entry => ({ id: note.id, kind: "note", at: note.createdAt, actor: note.authorRole, title: "Note", detail: note.message })
    ),
  ];
  // Reversed first, so what happened last stays on top when two dates are the same
  return entries
    .filter((entry): entry is ActivityEvent => Boolean(entry.at))
    .reverse()
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
