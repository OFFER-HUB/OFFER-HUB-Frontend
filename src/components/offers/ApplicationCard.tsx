"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { Application, ApplicationStatus } from "@/types/application.types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import { getStatusHelper } from "@/constants/status-map";
import { ORDER_PROPOSAL_STATUSES } from "@/types/application.types";

/** Proposals the client can still answer. */
const OPEN_STATUSES: ReadonlySet<ApplicationStatus> = new Set<ApplicationStatus>(["PENDING", "SHORTLISTED"]);

export interface ApplicationCardProps {
  application: Application;
  /** Opens the confirmation. Leave it out when the job can't take a choice now. */
  onChoose?: (application: Application) => void;
  onReject?: (applicationId: string) => Promise<void>;
  showActions?: boolean;
  variant?: "client" | "freelancer";
  onWithdraw?: (applicationId: string) => void;
}

export function ApplicationCard({
  application,
  onChoose,
  onReject,
  showActions = false,
  variant = "client",
  onWithdraw,
}: ApplicationCardProps): React.JSX.Element {
  const router = useRouter();
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const freelancerName = getMarketplaceUserDisplayName(application.freelancer);
  const proposalDate = formatDate(application.createdAt);

  async function handleReject() {
    if (!onReject) return;
    setIsProcessing(true);
    try {
      await onReject(application.id);
      setShowRejectModal(false);
    } finally {
      setIsProcessing(false);
    }
  }

  if (variant === "freelancer") {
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

  return (
    <>
      <div
        className={cn(
          "p-4 rounded-xl bg-background",
          "shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]"
        )}
      >
        <div className="flex items-start gap-4">
          {application.freelancer?.avatarUrl ? (
            <img
              src={application.freelancer.avatarUrl}
              alt={freelancerName}
              className="w-12 h-12 rounded-full object-cover flex-shrink-0 shadow-[3px_3px_6px_#d1d5db,-3px_-3px_6px_#ffffff]"
            />
          ) : (
            <div
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0",
                "bg-primary text-white font-semibold text-lg"
              )}
            >
              {freelancerName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-col items-start gap-2 mb-1 sm:flex-row sm:justify-between">
              <h3 className="font-medium text-text-primary">{freelancerName}</h3>
              <StatusBadge kind="proposal" status={application.status} />
            </div>

            {application.freelancer?.professionalTitle && (
              <p className="text-sm text-text-secondary">{application.freelancer.professionalTitle}</p>
            )}

            {application.proposedRate && (
              <p className="text-sm text-primary font-medium mt-1">
                Proposed Rate: {formatUsdc(application.proposedRate, { compact: true })}
              </p>
            )}

            <p className="text-xs text-text-secondary mt-1">Applied on {proposalDate}</p>

            <div className="mt-3">
              <p className="text-sm font-medium text-text-primary mb-1">Cover Letter:</p>
              <p className="text-sm text-text-secondary line-clamp-3">{application.coverLetter}</p>
            </div>

            {showActions && OPEN_STATUSES.has(application.status) && (
              <div className="flex flex-wrap items-center gap-3 mt-4">
                {onChoose && (
                  <Button type="button" onClick={() => onChoose(application)}>
                    Choose
                  </Button>
                )}
                <Button type="button" variant="secondary" onClick={() => setShowRejectModal(true)}>
                  Decline
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onConfirm={handleReject}
        title="Decline proposal"
        message={`Are you sure you want to decline ${freelancerName}'s proposal? This action cannot be undone.`}
        confirmText="Decline"
        variant="danger"
        isLoading={isProcessing}
      />
    </>
  );
}
