import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";

/** The badge that replaces the metrics of a freelancer with no completed order yet. */
function NewBadge(): React.JSX.Element {
  return (
    <span
      title={COPY.newTooltip}
      className="inline-flex items-center rounded-lg bg-background px-2 py-0.5 text-helper font-semibold text-primary shadow-inset"
    >
      {COPY.newBadge}
      <span className="sr-only">: {COPY.newTooltip}</span>
    </span>
  );
}

export const ProposalMetric = { New: NewBadge };

/** One metric of a proposal on a phone card: a raised chip in the card's sunken well. */
export function MetricChip({ label, value, note }: { label: string; value: string; note?: string | null }): React.JSX.Element {
  return (
    <div className="min-w-0 rounded-xl bg-surface px-3 py-2 shadow-small">
      <p className="text-helper text-text-secondary">{label}</p>
      <p className="truncate text-body font-semibold text-text-primary">{value}</p>
      {note && <p className="text-helper text-text-secondary">{note}</p>}
    </div>
  );
}

/** What failed on a row, next to it. */
export function RowError({ message }: { message?: string }): React.JSX.Element | null {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-helper text-danger">
      {message}
    </p>
  );
}
