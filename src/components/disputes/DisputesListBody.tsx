"use client";

import { cn } from "@/lib/cn";
import { DisputeCard } from "@/components/disputes/DisputeCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { getDisputeTabLabel, type DisputeStatusFilter } from "@/lib/disputes/helpers";
import { PRIMARY_BUTTON } from "@/lib/styles";
import type { Dispute } from "@/types/dispute.types";

interface DisputesListBodyProps {
  disputes: Dispute[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  filter: DisputeStatusFilter;
  onLoadMore: () => void;
  onRetry: () => void;
  /** Where each card links to; defaults to the client detail route. */
  detailHref?: (dispute: Dispute) => string;
  /** Empty-state call to action, omitted by the freelancer list. */
  emptyAction?: { href: string; text: string };
  /** Extra classes for the scroll container (the freelancer list scrolls inside). */
  className?: string;
  /** Vertically centre the empty state in a full-height container. */
  centerEmpty?: boolean;
}

/** Loading / error / empty / results states of the dispute list, in one place. */
export function DisputesListBody({
  disputes,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  filter,
  onLoadMore,
  onRetry,
  detailHref,
  emptyAction,
  className,
  centerEmpty = false,
}: DisputesListBodyProps): React.JSX.Element {
  const emptyState = (
    <EmptyState
      icon={ICON_PATHS.flag}
      message={
        filter === "all"
          ? "No disputes found"
          : `No ${getDisputeTabLabel(filter).toLowerCase()} disputes`
      }
      linkHref={emptyAction?.href}
      linkText={emptyAction?.text}
    />
  );

  return (
    <div
      className={cn(
        "rounded-2xl p-4",
        "bg-white",
        "shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]",
        className
      )}
    >
      {isLoading ? (
        <LoadingState message="Loading disputes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : disputes.length === 0 ? (
        centerEmpty ? (
          <div className="flex items-center justify-center h-full">{emptyState}</div>
        ) : (
          emptyState
        )
      ) : (
        <div className="space-y-4">
          {disputes.map((dispute) => (
            <DisputeCard
              key={dispute.id}
              dispute={dispute}
              detailHref={detailHref?.(dispute)}
            />
          ))}
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className={cn(PRIMARY_BUTTON, "disabled:opacity-50")}
              >
                {isLoadingMore && <LoadingSpinner size="sm" className="text-primary" />}
                {isLoadingMore ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
