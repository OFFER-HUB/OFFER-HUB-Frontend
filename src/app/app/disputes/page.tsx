"use client";

import { Suspense } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { DisputeCreatedBanner } from "@/components/disputes/DisputeCreatedBanner";
import { DisputeListSkeleton } from "@/components/disputes/DisputeListSkeleton";
import { DisputeStatusFilterTabs } from "@/components/disputes/DisputeStatusFilterTabs";
import { DisputesListBody } from "@/components/disputes/DisputesListBody";
import { useDisputeList } from "@/hooks/useDisputeList";
import { FILLED_PRIMARY_BUTTON } from "@/lib/styles";

function DisputesScreen(): React.JSX.Element {
  const list = useDisputeList({ mode: "client" });

  return (
    <div className="space-y-6">
      <DisputeCreatedBanner />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Disputes</h1>
          <p className="text-text-secondary mt-1">Manage and track your dispute cases</p>
        </div>
        <Link
          href="/app/disputes/new"
          className={cn(FILLED_PRIMARY_BUTTON, "inline-flex items-center justify-center gap-2")}
        >
          <Icon path={ICON_PATHS.plus} size="md" />
          Open Dispute
        </Link>
      </div>

      <DisputeStatusFilterTabs value={list.filter} onChange={list.changeFilter} />

      <DisputesListBody
        disputes={list.disputes}
        isLoading={list.isLoading}
        isLoadingMore={list.isLoadingMore}
        hasMore={list.hasMore}
        error={list.error}
        filter={list.filter}
        onLoadMore={() => void list.loadMore()}
        onRetry={list.refresh}
        emptyAction={{ href: "/app/disputes/new", text: "Open a dispute" }}
      />
    </div>
  );
}

export default function DisputesPage(): React.JSX.Element {
  return (
    <Suspense fallback={<DisputeListSkeleton />}>
      <DisputesScreen />
    </Suspense>
  );
}
