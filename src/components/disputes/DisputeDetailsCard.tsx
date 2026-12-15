import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { NEUMORPHIC_CARD, NEUMORPHIC_INSET } from "@/lib/styles";
import { DISPUTE_REASON_LABELS } from "@/types/dispute.types";
import type { Dispute } from "@/types/dispute.types";

interface DisputeDetailsCardProps {
  dispute: Dispute;
  /** Which side of the dispute is reading the page, used to label the other party. */
  viewer: "client" | "freelancer";
  /** Order/offer or service the dispute is about. */
  related: { title: string; href: string; label: string };
}

/** Reason, parties, description and linked record of a dispute. */
export function DisputeDetailsCard({
  dispute,
  viewer,
  related,
}: DisputeDetailsCardProps): React.JSX.Element {
  const counterparty =
    viewer === "freelancer"
      ? { label: "Client", name: dispute.clientName || "Unknown" }
      : dispute.freelancerName
        ? { label: "Freelancer", name: dispute.freelancerName }
        : dispute.clientName
          ? { label: "Client", name: dispute.clientName }
          : undefined;

  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Dispute Details</h2>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <p className="text-text-secondary text-sm mb-1">Reason</p>
            <p className="text-text-primary font-medium">
              {DISPUTE_REASON_LABELS[dispute.reason]}
            </p>
          </div>
          {counterparty && (
            <div className="flex-1 min-w-[200px]">
              <p className="text-text-secondary text-sm mb-1">{counterparty.label}</p>
              <p className="text-text-primary font-medium">{counterparty.name}</p>
            </div>
          )}
        </div>
        <div>
          <p className="text-text-secondary text-sm mb-1">Description</p>
          <p className="text-text-primary">{dispute.description}</p>
        </div>
        <div>
          <p className="text-text-secondary text-sm mb-1">{related.title}</p>
          <Link
            href={related.href}
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <Icon path={ICON_PATHS.briefcase} size="sm" />
            {related.label}
          </Link>
        </div>
      </div>

      {dispute.resolution && (
        <div className={cn("mt-4 p-4 rounded-xl", NEUMORPHIC_INSET)}>
          <p className="text-sm font-medium text-success mb-2">Resolution</p>
          <p className="text-text-primary">{dispute.resolution}</p>
        </div>
      )}
    </div>
  );
}
