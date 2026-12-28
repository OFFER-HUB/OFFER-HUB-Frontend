import { Fragment } from "react";
import { ClampedText } from "@/components/ui/ClampedText";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import type { ProposalSort } from "@/lib/proposals/compare";
import { proposalFacts } from "@/lib/proposals/format";
import type { Application } from "@/types/application.types";
import { ProposalActions, type ProposalRowHandlers } from "./ProposalActions";
import { ProposalFreelancerCell } from "./ProposalFreelancerCell";
import { ProposalMetric, RowError } from "./ProposalParts";

interface ProposalsTableProps extends ProposalRowHandlers {
  proposals: Application[];
  budget: string | number;
  jobDays?: number | null;
  isJobOpen: boolean;
  sort: ProposalSort;
  rowErrors: Record<string, string>;
}

const SORTED_COLUMN: Partial<Record<ProposalSort, { column: "price" | "delivery" | "rating"; dir: "ascending" | "descending" }>> = {
  "price-asc": { column: "price", dir: "ascending" },
  "price-desc": { column: "price", dir: "descending" },
  delivery: { column: "delivery", dir: "ascending" },
  rating: { column: "rating", dir: "descending" },
};

/** The comparison on a wide screen: a real table, one proposal per row with its pitch under it. */
export function ProposalsTable({ proposals, budget, jobDays, isJobOpen, sort, rowErrors, ...handlers }: ProposalsTableProps): React.JSX.Element {
  const sorted = SORTED_COLUMN[sort];
  const ariaSort = (column: "price" | "delivery" | "rating") => (sorted?.column === column ? sorted.dir : undefined);
  const th = "sticky top-0 whitespace-nowrap bg-surface px-3 py-2 text-left text-helper font-semibold text-text-secondary";

  return (
    <table className="w-full border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={th}>{COPY.columns.freelancer}</th>
          <th scope="col" className={th} aria-sort={ariaSort("price")}>{COPY.columns.price}</th>
          <th scope="col" className={th} aria-sort={ariaSort("delivery")}>{COPY.columns.delivery}</th>
          <th scope="col" className={th} aria-sort={ariaSort("rating")}>{COPY.columns.rating}</th>
          <th scope="col" className={th}>{COPY.columns.completed}</th>
          <th scope="col" className={th}>{COPY.columns.onTime}</th>
          <th scope="col" className={th}><span className="sr-only">{COPY.columns.actions}</span></th>
        </tr>
      </thead>
      <tbody>
        {proposals.map((proposal) => {
          const facts = proposalFacts(proposal, budget, jobDays);
          const td = "px-3 py-3 align-middle text-body text-text-primary";
          return (
            <Fragment key={proposal.id}>
              <tr data-proposal={proposal.id}>
                <td className={`${td} border-t border-border-light`}>
                  <ProposalFreelancerCell proposal={proposal} facts={facts} />
                </td>
                <td className={`${td} border-t border-border-light whitespace-nowrap`}>
                  <span className="font-semibold">{facts.price}</span>
                  {facts.priceNote && <span className="block text-helper text-text-secondary">{facts.priceNote}</span>}
                </td>
                <td className={`${td} border-t border-border-light whitespace-nowrap`}>{facts.delivery}</td>
                {facts.isNew ? (
                  <td colSpan={3} className={`${td} border-t border-border-light`}>
                    <ProposalMetric.New />
                  </td>
                ) : (
                  <>
                    <td className={`${td} border-t border-border-light whitespace-nowrap`}>{facts.rating}</td>
                    <td className={`${td} border-t border-border-light`}>{facts.completed}</td>
                    <td className={`${td} border-t border-border-light`}>{facts.onTime}</td>
                  </>
                )}
                <td className={`${td} border-t border-border-light`}>
                  <ProposalActions proposal={proposal} facts={facts} isJobOpen={isJobOpen} layout="row" {...handlers} />
                </td>
              </tr>
              <tr>
                <td colSpan={7} className="px-3 pb-4">
                  {proposal.coverLetter && <ClampedText lines={2}>{proposal.coverLetter}</ClampedText>}
                  <RowError message={rowErrors[proposal.id]} />
                </td>
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
