"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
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
import { NEUMORPHIC_CARD } from "@/lib/styles";

const DISPUTES_HREF = "/app/freelancer/disputes";

export default function FreelancerDisputeDetailPage(): React.JSX.Element {
  const params = useParams();
  const { dispute, isLoading, error, refresh } = useDisputeDetail({
    disputeId: params.id as string,
    mode: "freelancer",
  });

  if (isLoading) {
    return <LoadingState message="Loading dispute..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  if (!dispute) {
    return <DisputeNotFound backHref={DISPUTES_HREF} fullHeight />;
  }

  const canContactSupport =
    dispute.status === "open" || dispute.status === "under_review";

  return (
    <div className="page-full-height flex flex-col">
      <div className="mb-4 shrink-0">
        <DisputeDetailHeader dispute={dispute} backHref={DISPUTES_HREF} />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 space-y-4">
            <DisputeDetailsCard
              dispute={dispute}
              viewer="freelancer"
              related={{
                title: "Related Service",
                href: `/app/freelancer/services/${dispute.offerId}`,
                label: "View Service Details",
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

            <DisputeQuickInfo dispute={dispute} />

            {canContactSupport && (
              <div className={NEUMORPHIC_CARD}>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Actions</h2>
                <div className="space-y-3">
                  <Link
                    href={`/app/chat?dispute=${dispute.id}`}
                    className={cn(
                      "flex items-center gap-3 w-full px-4 py-3 rounded-xl",
                      "bg-background text-text-primary",
                      "hover:bg-gray-100 transition-colors cursor-pointer"
                    )}
                  >
                    <Icon path={ICON_PATHS.chat} size="md" />
                    <span className="font-medium">Contact Support</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
