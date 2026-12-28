"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import type { UseOfferProposalsResult } from "@/hooks/useOfferProposals";
import type { Application } from "@/types/application.types";
import { ProposalRowCard } from "./ProposalRowCard";
import { ProposalsSortControl } from "./ProposalsSortControl";
import { ProposalsTable } from "./ProposalsTable";

interface ProposalsSectionProps {
  data: UseOfferProposalsResult;
  budget: string | number;
  jobDays?: number | null;
  /** The job takes choices and shortlists only while it is open. */
  isJobOpen: boolean;
  onChoose: (proposal: Application) => void;
  /** The job's public page, for "Copy job link". */
  jobUrl: string;
}

function Skeleton(): React.JSX.Element {
  return (
    <div role="status" aria-label={COPY.loading} className="space-y-3">
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-16 animate-pulse rounded-xl bg-background shadow-inset" />
      ))}
    </div>
  );
}

/** The job's proposals as a comparison (H-03): sortable table on a wide screen, cards on a phone. */
export function ProposalsSection({ data, budget, jobDays, isJobOpen, onChoose, jobUrl }: ProposalsSectionProps): React.JSX.Element {
  const [isCopied, setIsCopied] = useState(false);
  const { proposals, shown, isLoading, error, refetch, sort, setSort, filter, setFilter, shortlistedCount, rowErrors } = data;
  const handlers = { onChoose: isJobOpen ? onChoose : undefined, onToggleShortlist: data.toggleShortlist, onDecline: data.decline };

  const copyLink = (): void => {
    void navigator.clipboard?.writeText(jobUrl).then(() => setIsCopied(true));
  };

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton />;
  else if (error && proposals.length === 0) body = <ErrorState title={COPY.loadError} message={COPY.loadErrorHint} retryLabel={COPY.retry} onRetry={() => void refetch()} />;
  else if (proposals.length === 0)
    body = <EmptyState icon={ICON_PATHS.users} title={COPY.empty.title} message={COPY.empty.message} actionLabel={isCopied ? COPY.empty.copied : COPY.empty.copy} onAction={copyLink} />;
  else
    body = (
      <>
        <ProposalsSortControl sort={sort} onSort={setSort} filter={filter} onFilter={setFilter} shortlistedCount={shortlistedCount} />
        {shown.length === 0 ? (
          <p className="py-6 text-center text-body text-text-secondary">{COPY.emptyShortlist}</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <ProposalsTable proposals={shown} budget={budget} jobDays={jobDays} isJobOpen={isJobOpen} sort={sort} rowErrors={rowErrors} {...handlers} />
            </div>
            <div className="space-y-3 lg:hidden">
              {shown.map((proposal) => (
                <ProposalRowCard
                  key={proposal.id}
                  proposal={proposal}
                  budget={budget}
                  jobDays={jobDays}
                  isJobOpen={isJobOpen}
                  error={rowErrors[proposal.id]}
                  {...handlers}
                />
              ))}
            </div>
          </>
        )}
      </>
    );

  return (
    <Card as="section" aria-labelledby="proposals-title" className="space-y-4">
      <div>
        <h2 id="proposals-title" className="text-title font-semibold text-text-primary">
          {COPY.title(proposals.length)}
        </h2>
        <p className="mt-1 text-helper text-text-secondary">{COPY.helper}</p>
      </div>
      {body}
    </Card>
  );
}
