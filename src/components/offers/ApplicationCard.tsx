"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ButtonLink } from "@/components/ui/Button";
import type { Application } from "@/types/application.types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";
import { getStatusHelper } from "@/constants/status-map";
import { ORDER_PROPOSAL_STATUSES } from "@/types/application.types";

export interface ApplicationCardProps {
  application: Application;
  onWithdraw?: (applicationId: string) => void;
}

/**
 * One of the freelancer's own proposals. The client compares a job's proposals
 * in `ProposalsSection` instead (H-03).
 */
export function ApplicationCard({ application, onWithdraw }: ApplicationCardProps): React.JSX.Element {
  const router = useRouter();
  const proposalDate = formatDate(application.createdAt);

  return (
    <div
      className={cn(
        "p-6 rounded-3xl bg-white",
        "shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-col items-start gap-2 mb-2 sm:flex-row sm:gap-3">
            <h3 className="text-lg font-semibold text-text-primary sm:flex-1">
              {application.offer?.title || "Proposal"}
            </h3>
            <StatusBadge kind="proposal" status={application.status} />
          </div>

          <div className="flex items-center gap-4 text-sm text-text-secondary mb-3">
            {application.offer?.budget && (
              <>
                <span>Budget: {formatUsdc(application.offer.budget, { compact: true })}</span>
                <span>•</span>
              </>
            )}
            <span>Applied {proposalDate}</span>
            {application.proposedRate && (
              <>
                <span>•</span>
                <span className="text-primary font-medium">Your rate: {formatUsdc(application.proposedRate, { compact: true })}</span>
              </>
            )}
          </div>

          <p className="mb-3 text-body text-text-primary">
            {getStatusHelper("proposal", application.status, "freelancer")}
          </p>

          <div
            className={cn(
              "p-3 rounded-lg bg-background",
              "shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]"
            )}
          >
            <p className="text-sm font-medium text-text-primary mb-1">Your Cover Letter:</p>
            <p className="text-sm text-text-secondary">{application.coverLetter}</p>
          </div>

          <div className="flex items-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => router.push(`/marketplace/offers/${application.offerId}`)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium",
                "bg-primary text-white hover:bg-primary-hover transition-colors"
              )}
            >
              <Icon path={ICON_PATHS.eye} size="sm" />
              View job
            </button>

            {application.orderId && ORDER_PROPOSAL_STATUSES.has(application.status) && (
              <ButtonLink href={`/app/orders/${application.orderId}`} variant="secondary" size="sm">
                View order
              </ButtonLink>
            )}

            {application.status === "PENDING" && onWithdraw && (
              <button
                type="button"
                onClick={() => onWithdraw(application.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium",
                  "text-error hover:bg-error/10 transition-colors"
                )}
              >
                <Icon path={ICON_PATHS.close} size="sm" />
                Withdraw
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
