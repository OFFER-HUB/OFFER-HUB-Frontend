"use client";

import { useParams } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { DisputeComments } from "@/components/disputes/DisputeComments";
import { DisputeDetailHeader } from "@/components/disputes/DisputeDetailHeader";
import { DisputeDetailsCard } from "@/components/disputes/DisputeDetailsCard";
import { DisputeEvidenceCard } from "@/components/disputes/DisputeEvidenceCard";
import { DisputeNotFound } from "@/components/disputes/DisputeNotFound";
import { DisputeQuickInfo } from "@/components/disputes/DisputeQuickInfo";
import { DisputeTimeline } from "@/components/disputes/DisputeTimeline";
import { useDisputeDetail } from "@/hooks/useDisputeDetail";
import { DANGER_BUTTON, NEUMORPHIC_CARD } from "@/lib/styles";

const DISPUTES_HREF = "/app/disputes";

export default function DisputeDetailPage(): React.JSX.Element {
  const params = useParams();
  const { dispute, isLoading, error, refresh, cancel, isCancelling } = useDisputeDetail({
    disputeId: params.id as string,
    mode: "client",
  });

  if (isLoading) {
    return <LoadingState message="Loading dispute..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  if (!dispute) {
    return <DisputeNotFound backHref={DISPUTES_HREF} />;
  }

  return (
    <div className="space-y-4">
      <DisputeDetailHeader dispute={dispute} backHref={DISPUTES_HREF} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          <DisputeDetailsCard
            dispute={dispute}
            viewer="client"
            related={{
              title: "Related Offer",
              href: `/app/client/offers/${dispute.offerId}`,
              label: "View Offer Details",
            }}
          />

          <DisputeEvidenceCard dispute={dispute} />

          <DisputeComments
            comments={dispute.comments}
            supportHref={`/app/chat?dispute=${dispute.id}`}
          />
        </div>

        <div className="space-y-4">
          <div className={NEUMORPHIC_CARD}>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Timeline</h2>
            <DisputeTimeline events={dispute.events} />
          </div>

          <DisputeQuickInfo
            dispute={dispute}
            footer={
              dispute.status === "open" ? (
                <button
                  type="button"
                  onClick={() => void cancel()}
                  disabled={isCancelling}
                  className={cn(DANGER_BUTTON, "w-full justify-center")}
                >
                  {isCancelling ? (
                    <LoadingSpinner size="sm" className="text-error" />
                  ) : (
                    <Icon path={ICON_PATHS.close} size="sm" />
                  )}
                  {isCancelling ? "Cancelling..." : "Cancel Dispute"}
                </button>
              ) : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
