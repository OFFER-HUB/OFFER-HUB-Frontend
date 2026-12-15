"use client";

import { cn } from "@/lib/cn";
import {
  DISPUTE_STATUS_FILTERS,
  getDisputeTabLabel,
  type DisputeStatusFilter,
} from "@/lib/disputes/helpers";
import { NEUMORPHIC_CARD } from "@/lib/styles";

interface DisputeStatusFilterTabsProps {
  value: DisputeStatusFilter;
  onChange: (status: DisputeStatusFilter) => void;
  className?: string;
}

/** All / Open / Under Review / Resolved / Closed tab strip of the dispute lists. */
export function DisputeStatusFilterTabs({
  value,
  onChange,
  className,
}: DisputeStatusFilterTabsProps): React.JSX.Element {
  return (
    <div className={cn(NEUMORPHIC_CARD, className)}>
      <div className="flex flex-wrap gap-2">
        {DISPUTE_STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onChange(status)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium",
              "transition-all duration-200 cursor-pointer",
              value === status
                ? "bg-primary text-white shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]"
                : "bg-background text-text-secondary hover:text-text-primary shadow-[inset_1px_1px_2px_#d1d5db,inset_-1px_-1px_2px_#ffffff]"
            )}
          >
            {getDisputeTabLabel(status)}
          </button>
        ))}
      </div>
    </div>
  );
}
