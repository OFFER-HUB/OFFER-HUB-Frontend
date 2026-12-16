"use client";

import { Suspense } from "react";
import { DisputeCreatedBanner } from "@/components/disputes/DisputeCreatedBanner";
import { DisputeListSkeleton } from "@/components/disputes/DisputeListSkeleton";
import { DisputeStatusFilterTabs } from "@/components/disputes/DisputeStatusFilterTabs";
import { DisputesListBody } from "@/components/disputes/DisputesListBody";
import { useDisputeList } from "@/hooks/useDisputeList";

function FreelancerDisputesScreen(): React.JSX.Element {
  const list = useDisputeList({ mode: "freelancer" });

  return (
    <div className="flex flex-col h-full">
      <DisputeCreatedBanner className="mb-4 flex-shrink-0" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">My Disputes</h1>
          <p className="text-text-secondary mt-1">
            View and manage disputes related to your services
          </p>
        </div>
      </div>

      <DisputeStatusFilterTabs
        value={list.filter}
        onChange={list.changeFilter}
        className="mb-4 flex-shrink-0"
      />

      <DisputesListBody
        disputes={list.disputes}
        isLoading={list.isLoading}
        isLoadingMore={list.isLoadingMore}
        hasMore={list.hasMore}
        error={list.error}
        filter={list.filter}
        onLoadMore={() => void list.loadMore()}
        onRetry={list.refresh}
        detailHref={(dispute) => `/app/freelancer/disputes/${dispute.id}`}
        className="flex-1 min-h-0 overflow-y-auto"
        centerEmpty
      />
    </div>
  );
}

export default function FreelancerDisputesPage(): React.JSX.Element {
  return (
    <Suspense fallback={<DisputeListSkeleton withAction={false} />}>
      <FreelancerDisputesScreen />
    </Suspense>
  );
}
