import { cn } from "@/lib/cn";
import { DISPUTE_STATUS_COLORS } from "@/lib/disputes/helpers";
import { DISPUTE_STATUS_LABELS, type DisputeStatus } from "@/types/dispute.types";

interface DisputeStatusBadgeProps {
  status: DisputeStatus;
  size?: "sm" | "md";
  className?: string;
}

/** One status pill, used by both the client and freelancer dispute pages. */
export function DisputeStatusBadge({
  status,
  size = "md",
  className,
}: DisputeStatusBadgeProps): React.JSX.Element {
  return (
    <span
      className={cn(
        "font-medium",
        size === "md" ? "px-3 py-1 rounded-lg text-sm" : "px-2 py-0.5 rounded text-xs",
        DISPUTE_STATUS_COLORS[status],
        className
      )}
    >
      {DISPUTE_STATUS_LABELS[status]}
    </span>
  );
}
