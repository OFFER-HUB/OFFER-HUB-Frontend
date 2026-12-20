import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { TONE_CLASS } from "@/components/ui/StatusBadge";
import { ORDER_PROGRESS_STEPS } from "@/constants/order-steps";
import type { Tone } from "@/constants/status-map";
import { cn } from "@/lib/cn";
import type { OrderProgress, ProgressMarker } from "@/lib/orders/progress";

const MARKER: Record<ProgressMarker, { label: string; tone: Tone }> = {
  securing: { label: "Securing…", tone: "info" },
  dispute: { label: "Dispute", tone: "danger" },
  refunded: { label: "Refunded", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
};

function Marker({ marker, revision }: Pick<OrderProgress, "marker" | "revision">): React.JSX.Element | null {
  if (!marker && !revision) return null;
  const { label, tone } = marker ? MARKER[marker] : { label: `Rev ${revision?.round}/${revision?.allowed}`, tone: "info" as const };
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold", TONE_CLASS[tone])}>
      {marker === "dispute" && <span className="size-1.5 rounded-full bg-current" />}
      {label}
    </span>
  );
}

/** What a screen reader says for a step: "In progress, current, changes requested round 1 of 2". */
function describeStep(label: string, state: string, { marker, revision }: OrderProgress, isCurrent: boolean): string {
  const parts = [label, state];
  if (isCurrent && marker) parts.push(MARKER[marker].label.replace("…", "").toLowerCase());
  if (isCurrent && revision) parts.push(`changes requested round ${revision.round} of ${revision.allowed}`);
  return parts.join(", ");
}

/**
 * The six steps of an order. Below 820px it is a single
 * row: small dots, then the label of the current step.
 */
export function OrderProgressStepper({ progress }: { progress: OrderProgress }): React.JSX.Element {
  const { index: current, marker, revision, isTerminal } = progress;
  const lastIndex = ORDER_PROGRESS_STEPS.length - 1;
  const isPaid = isTerminal && marker === null;

  return (
    <Card padding="none" className="flex items-center gap-4 p-4 workspace:block workspace:p-6">
      <ol aria-label="Order progress" className="flex min-w-0 flex-1 workspace:grid workspace:grid-cols-6">
        {ORDER_PROGRESS_STEPS.map((label, index) => {
          const isCurrent = index === current;
          const isPassed = index < current || (isCurrent && isPaid);
          const state = isPassed ? "completed" : isCurrent ? "current" : "not started";
          return (
            <li
              key={label}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "relative flex flex-col items-center workspace:flex-auto",
                index < lastIndex ? "flex-1 items-start workspace:items-center" : "flex-none"
              )}
            >
              {index < lastIndex && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-5 right-1 top-2 -translate-y-1/2 border-t-2 workspace:left-[calc(50%+1.25rem)] workspace:right-[calc(-50%+1.25rem)] workspace:top-4",
                    index < current ? "border-primary" : "border-border-light",
                    isCurrent && isTerminal && "border-dashed border-text-secondary"
                  )}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-4 items-center justify-center rounded-full text-helper font-semibold workspace:size-8",
                  isPassed && "bg-primary text-white shadow-small",
                  isCurrent && !isPassed && "bg-surface text-primary ring-2 ring-primary",
                  index > current && "bg-background text-text-secondary shadow-inset"
                )}
              >
                {isPassed ? (
                  <Icon path={ICON_PATHS.tick} size="sm" className="size-3 workspace:size-4" />
                ) : (
                  <span className="hidden workspace:inline">{index + 1}</span>
                )}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "mt-2 hidden text-center text-helper workspace:block",
                  isCurrent ? "font-semibold text-text-primary" : "text-text-secondary"
                )}
              >
                {label}
              </span>
              {isCurrent && (
                <span aria-hidden="true" className="mt-1 hidden workspace:inline-flex">
                  <Marker marker={marker} revision={revision} />
                </span>
              )}
              <span className="sr-only">{describeStep(label, state, progress, isCurrent)}</span>
            </li>
          );
        })}
      </ol>
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center gap-2 text-helper font-semibold text-text-primary workspace:hidden"
      >
        {ORDER_PROGRESS_STEPS[current]}
        <Marker marker={marker} revision={revision} />
      </span>
    </Card>
  );
}
