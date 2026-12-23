"use client";

import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ORDER_MILESTONES_COPY as COPY, type MilestoneStage } from "@/constants/order-milestones-copy";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";
import { currentMilestone, milestoneCriteria, orderMilestones } from "@/lib/orders/milestones";
import type { Milestone, Order } from "@/types/order.types";

interface OrderMilestonesCardProps {
  order: Order;
  isSeller: boolean;
}

const CHIP = "shrink-0 rounded-lg px-2 py-0.5 text-helper font-semibold shadow-inset";

const STAGE_CLASS: Record<MilestoneStage, string> = {
  paid: "text-success",
  delivered: "text-warning",
  claimable: "text-warning",
  late: "text-danger",
  current: "text-primary",
  upcoming: "text-text-secondary",
};

function stageOf(milestone: Milestone, isCurrent: boolean): MilestoneStage {
  if (milestone.status === "RELEASED") return "paid";
  if (isCurrent && milestone.claimable) return "claimable";
  if (isCurrent && milestone.late) return "late";
  if (milestone.status === "COMPLETED" || (isCurrent && milestone.deliveredAt)) return "delivered";
  return isCurrent ? "current" : "upcoming";
}

/**
 * The plan of an order paid in milestones (OFFER-HUB-API#500), in escrow
 * order: what each milestone pays, when it is due and what it is checked
 * against. The current one is marked. Nothing for an order paid in one release.
 */
export function OrderMilestonesCard({ order, isSeller }: OrderMilestonesCardProps): React.JSX.Element | null {
  const milestones = orderMilestones(order);
  if (milestones.length === 0) return null;
  const current = currentMilestone(order);
  const released = milestones.filter((m) => m.status === "RELEASED").length;

  return (
    <Card as="section" aria-labelledby="order-milestones-title">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-background text-primary shadow-inset">
          <Icon path={ICON_PATHS.list} size="sm" />
        </span>
        <div>
          <h2 id="order-milestones-title" className="text-title font-semibold text-text-primary">{COPY.title}</h2>
          <p className="text-helper text-text-secondary">{COPY.progress(released, milestones.length)}</p>
        </div>
      </div>

      <ol className="space-y-3">
        {milestones.map((milestone, index) => {
          const isCurrent = current?.milestone.id === milestone.id;
          const stage = stageOf(milestone, isCurrent);
          const criteria = milestoneCriteria(order, milestone);
          const net = milestone.feeBreakdown?.netReceived;
          return (
            <li
              key={milestone.id}
              aria-current={isCurrent ? "step" : undefined}
              className={cn("rounded-xl bg-background p-4 shadow-inset", isCurrent && "ring-2 ring-primary")}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-helper text-text-secondary">{COPY.position(index + 1, milestones.length)}</p>
                  <p className="text-body font-semibold text-text-primary">{milestone.title}</p>
                </div>
                <span className={cn(CHIP, STAGE_CLASS[stage])}>{COPY.stage[stage]}</span>
              </div>

              <dl className="mt-3 grid gap-x-4 gap-y-1 text-helper sm:grid-cols-3">
                <div>
                  <dt className="text-text-secondary">{COPY.amount}</dt>
                  <dd className="font-semibold text-text-primary">{formatUsdc(milestone.amount)}</dd>
                </div>
                {net && (
                  <div>
                    <dt className="text-text-secondary">{isSeller ? COPY.youReceive : COPY.freelancerReceives}</dt>
                    <dd className="font-semibold text-text-primary">{formatUsdc(net)}</dd>
                  </div>
                )}
                {milestone.dueAt && (
                  <div>
                    <dt className="text-text-secondary">{stage === "paid" ? COPY.wasDue : COPY.due}</dt>
                    <dd className="font-semibold text-text-primary">{formatDate(milestone.dueAt)}</dd>
                  </div>
                )}
              </dl>

              {criteria.length > 0 && (
                <div className="mt-3">
                  <p className="text-helper text-text-secondary">{COPY.criteria}</p>
                  <ul className="mt-1 space-y-0.5 text-helper text-text-primary">
                    {criteria.map((text) => (
                      <li key={text} className="flex items-start gap-1.5">
                        <Icon path={ICON_PATHS.check} size="sm" className="mt-px shrink-0 text-text-secondary" />
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
