import { EvidenceList } from "@/components/disputes/EvidenceList";
import { toEvidenceUploadItems } from "@/lib/disputes/helpers";
import { NEUMORPHIC_CARD } from "@/lib/styles";
import type { Dispute } from "@/types/dispute.types";

interface DisputeEvidenceCardProps {
  dispute: Dispute;
}

/** Evidence attached to a dispute; renders nothing when there is none. */
export function DisputeEvidenceCard({
  dispute,
}: DisputeEvidenceCardProps): React.JSX.Element | null {
  const count = dispute.evidence?.length ?? 0;
  if (count === 0) return null;

  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">
        Evidence ({count})
      </h2>
      <EvidenceList items={toEvidenceUploadItems(dispute)} />
    </div>
  );
}
