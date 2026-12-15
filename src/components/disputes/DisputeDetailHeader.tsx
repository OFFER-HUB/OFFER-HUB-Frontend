import Link from "next/link";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { DisputeStatusBadge } from "@/components/disputes/DisputeStatusBadge";
import { ICON_BUTTON } from "@/lib/styles";
import { formatDate } from "@/lib/date-formatters";
import type { Dispute } from "@/types/dispute.types";

interface DisputeDetailHeaderProps {
  dispute: Dispute;
  /** List the back arrow returns to (client or freelancer disputes). */
  backHref: string;
}

/** Back arrow, offer title, status pill and "opened on" line. */
export function DisputeDetailHeader({
  dispute,
  backHref,
}: DisputeDetailHeaderProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-4">
      <Link href={backHref} className={ICON_BUTTON}>
        <Icon path={ICON_PATHS.chevronLeft} size="md" className="text-text-primary" />
      </Link>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-text-primary truncate">
            {dispute.offerTitle}
          </h1>
          <DisputeStatusBadge status={dispute.status} className="shrink-0" />
        </div>
        <p className="text-text-secondary mt-1">
          Dispute #{dispute.id} • Opened {formatDate(dispute.createdAt)}
        </p>
      </div>
    </div>
  );
}
