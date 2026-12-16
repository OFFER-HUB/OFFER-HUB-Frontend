import { InfoRow } from "@/components/disputes/InfoRow";
import { DisputeStatusBadge } from "@/components/disputes/DisputeStatusBadge";
import { NEUMORPHIC_CARD } from "@/lib/styles";
import { formatDate } from "@/lib/date-formatters";
import type { Dispute } from "@/types/dispute.types";

interface DisputeQuickInfoProps {
  dispute: Dispute;
  /** Extra block under the rows, e.g. the client's "Cancel Dispute" action. */
  footer?: React.ReactNode;
}

/** Status, dates, evidence and comment counts of a dispute. */
export function DisputeQuickInfo({
  dispute,
  footer,
}: DisputeQuickInfoProps): React.JSX.Element {
  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Info</h2>
      <div className="space-y-3">
        <InfoRow label="Status">
          <DisputeStatusBadge status={dispute.status} size="sm" />
        </InfoRow>
        <InfoRow label="Created">
          <span className="text-text-primary text-sm">{formatDate(dispute.createdAt)}</span>
        </InfoRow>
        <InfoRow label="Last Updated">
          <span className="text-text-primary text-sm">{formatDate(dispute.updatedAt)}</span>
        </InfoRow>
        <InfoRow label="Evidence Files">
          <span className="text-text-primary text-sm">{dispute.evidence?.length ?? 0}</span>
        </InfoRow>
        <InfoRow label="Comments">
          <span className="text-text-primary text-sm">{dispute.comments.length}</span>
        </InfoRow>

        {footer && <div className="pt-3 border-t border-border-light">{footer}</div>}
      </div>
    </div>
  );
}
