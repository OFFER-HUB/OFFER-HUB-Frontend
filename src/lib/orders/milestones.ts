import type { Milestone, Order } from "@/types/order.types";

/** A milestone with its place in the plan. */
export interface PlacedMilestone {
  milestone: Milestone;
  /** 1-based, in escrow order. */
  position: number;
  count: number;
}

/**
 * The milestones of an order paid in milestones (OFFER-HUB-API#500), in
 * escrow order. Empty for an order paid in one release, which looks the same
 * as before milestones existed.
 */
export function orderMilestones(order: Pick<Order, "milestones">): Milestone[] {
  const milestones = order.milestones ?? [];
  if (milestones.length <= 1) return [];
  return milestones
    .map((milestone, index) => ({ milestone, index }))
    .sort((a, b) => (a.milestone.onChainIndex ?? a.index) - (b.milestone.onChainIndex ?? b.index))
    .map(({ milestone }) => milestone);
}

/**
 * The milestone being worked on: the one the next action is about, or else the
 * lowest one not released. Null when every milestone is released, or for an
 * order paid in one release.
 */
export function currentMilestone(order: Pick<Order, "milestones" | "nextActionMilestoneRef">): PlacedMilestone | null {
  const milestones = orderMilestones(order);
  const byRef = order.nextActionMilestoneRef
    ? milestones.findIndex((m) => m.milestoneRef === order.nextActionMilestoneRef)
    : -1;
  const index = byRef !== -1 ? byRef : milestones.findIndex((m) => m.status !== "RELEASED");
  return index === -1 ? null : { milestone: milestones[index], position: index + 1, count: milestones.length };
}

/** "Milestone 2 of 3: Final designs" */
export const milestoneName = ({ milestone, position, count }: PlacedMilestone): string =>
  `Milestone ${position} of ${count}: ${milestone.title}`;

/** The texts of the acceptance criteria a milestone is checked against, from the order scope. */
export function milestoneCriteria(order: Pick<Order, "scope">, milestone: Milestone): string[] {
  const byId = new Map((order.scope?.acceptanceCriteria ?? []).map(({ id, text }) => [id, text]));
  return (milestone.criteriaIds ?? []).map((id) => byId.get(id)).filter((text): text is string => Boolean(text));
}

/** What a late refund returns: every milestone not released yet, each with its own signature. */
export function unreleasedMilestones(order: Pick<Order, "milestones">): Milestone[] {
  return orderMilestones(order).filter((m) => m.status !== "RELEASED");
}

/** The milestone a delivery belongs to, by the milestone `id` the delivery carries. */
export function placeOf(order: Pick<Order, "milestones">, milestoneId: string | null | undefined): PlacedMilestone | null {
  const milestones = orderMilestones(order);
  const index = milestones.findIndex((m) => m.id === milestoneId);
  return index === -1 ? null : { milestone: milestones[index], position: index + 1, count: milestones.length };
}
