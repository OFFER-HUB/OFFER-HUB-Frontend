import { Card } from "@/components/ui/Card";
import { ClampedText } from "@/components/ui/ClampedText";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { proposalFacts } from "@/lib/proposals/format";
import type { Application } from "@/types/application.types";
import { ProposalActions, type ProposalRowHandlers } from "./ProposalActions";
import { ProposalFreelancerCell } from "./ProposalFreelancerCell";
import { MetricChip, ProposalMetric, RowError } from "./ProposalParts";

interface ProposalRowCardProps extends ProposalRowHandlers {
  proposal: Application;
  budget: string | number;
  jobDays?: number | null;
  isJobOpen: boolean;
  error?: string;
}

/** One proposal on a phone: who, the metrics as chips, the pitch and a full-width Choose. */
export function ProposalRowCard({ proposal, budget, jobDays, isJobOpen, error, ...handlers }: ProposalRowCardProps): React.JSX.Element {
  const facts = proposalFacts(proposal, budget, jobDays);
  return (
    <Card as="article" elevation="inset" padding="sm" aria-label={facts.name} className="space-y-3">
      <ProposalFreelancerCell proposal={proposal} facts={facts} />
      <div className="grid grid-cols-2 gap-2">
        <MetricChip label={COPY.columns.price} value={facts.price} note={facts.priceNote} />
        <MetricChip label={COPY.columns.delivery} value={facts.delivery} />
        {facts.isNew ? (
          <div className="col-span-2">
            <ProposalMetric.New />
          </div>
        ) : (
          <>
            <MetricChip label={COPY.columns.rating} value={facts.rating} />
            <MetricChip label={COPY.columns.completed} value={facts.completed} />
            <MetricChip label={COPY.columns.onTime} value={facts.onTime} />
          </>
        )}
      </div>
      {proposal.coverLetter && <ClampedText lines={2}>{proposal.coverLetter}</ClampedText>}
      <ProposalActions proposal={proposal} facts={facts} isJobOpen={isJobOpen} layout="card" {...handlers} />
      <RowError message={error} />
    </Card>
  );
}
