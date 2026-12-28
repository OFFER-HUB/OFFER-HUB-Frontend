import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import type { ProposalFacts } from "@/lib/proposals/format";
import type { Application } from "@/types/application.types";

/** Avatar, name linking to the public profile in a new tab, and professional title. */
export function ProposalFreelancerCell({ proposal, facts }: { proposal: Application; facts: ProposalFacts }): React.JSX.Element {
  const { freelancer } = proposal;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={facts.name} url={freelancer?.avatarUrl} />
      <div className="min-w-0">
        {freelancer ? (
          <Link
            href={`/marketplace/freelancers/${freelancer.id}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={COPY.profileLink(facts.name)}
            className="block truncate text-body font-semibold text-text-primary hover:text-primary hover:underline"
          >
            {facts.name}
          </Link>
        ) : (
          <p className="text-body font-semibold text-text-secondary">{facts.name}</p>
        )}
        {facts.title && <p className="truncate text-helper text-text-secondary">{facts.title}</p>}
      </div>
    </div>
  );
}
