import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { cn } from "@/lib/cn";
import { isOpenProposal, type ProposalFacts } from "@/lib/proposals/format";
import type { Application } from "@/types/application.types";
import { ProposalRowMenu } from "./ProposalRowMenu";
import { ShortlistToggle } from "./ShortlistToggle";

export interface ProposalRowHandlers {
  /** Missing while the job can't be chosen from (not open). */
  onChoose?: (proposal: Application) => void;
  onToggleShortlist: (id: string) => Promise<void>;
  onDecline: (id: string) => Promise<void>;
}

interface ProposalActionsProps extends ProposalRowHandlers {
  proposal: Application;
  facts: ProposalFacts;
  /** The job takes no more choices or shortlists (a proposal was chosen, or it is closed). */
  isJobOpen: boolean;
  /** Cards on a phone put Choose on its own full-width line. */
  layout: "row" | "card";
}

/** What the client can do with one proposal, or its status once there is nothing left to do. */
export function ProposalActions({ proposal, facts, isJobOpen, layout, onChoose, onToggleShortlist, onDecline }: ProposalActionsProps): React.JSX.Element {
  const canAct = isJobOpen && isOpenProposal(proposal);
  const choose = canAct && onChoose && (
    <Button
      type="button"
      size="sm"
      className={cn("min-h-11", layout === "card" && "w-full")}
      disabled={facts.isUnavailable}
      onClick={() => onChoose(proposal)}
    >
      {COPY.choose}
    </Button>
  );
  return (
    <div className={cn("flex items-center gap-2", layout === "row" ? "justify-end" : "flex-wrap")}>
      {proposal.status !== "PENDING" && !(canAct && proposal.status === "SHORTLISTED") && <StatusBadge kind="proposal" status={proposal.status} />}
      {canAct && <ShortlistToggle isOn={proposal.status === "SHORTLISTED"} onToggle={() => void onToggleShortlist(proposal.id)} compact={layout === "row"} />}
      {layout === "row" && choose}
      <ProposalRowMenu proposal={proposal} name={facts.name} onDecline={canAct ? () => onDecline(proposal.id) : undefined} />
      {layout === "card" && choose && <div className="basis-full">{choose}</div>}
    </div>
  );
}
