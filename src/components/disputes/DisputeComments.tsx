import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import {
  DISPUTE_COMMENT_ROLE_COLORS,
  DISPUTE_COMMENT_ROLE_LABELS,
} from "@/lib/disputes/helpers";
import { NEUMORPHIC_CARD, NEUMORPHIC_INSET } from "@/lib/styles";
import { formatDateTime } from "@/lib/date-formatters";
import type { DisputeComment } from "@/types/dispute.types";

interface DisputeCommentsProps {
  comments: DisputeComment[];
  /** Chat thread where the user can send extra details while comments are unavailable. */
  supportHref: string;
}

/**
 * Comments of a dispute plus the "posting not available" notice.
 *
 * The disputes API has no comment endpoint yet, so neither page renders a
 * composer: the previous versions faked the request with a `setTimeout` and
 * appended a local comment that disappeared on reload.
 */
export function DisputeComments({
  comments,
  supportHref,
}: DisputeCommentsProps): React.JSX.Element {
  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">
        Comments ({comments.length})
      </h2>

      {comments.length === 0 ? (
        <p className="text-text-secondary text-sm">No comments yet.</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className={cn("p-4 rounded-xl border", DISPUTE_COMMENT_ROLE_COLORS[comment.authorRole])}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-primary">{comment.author}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-background text-text-secondary">
                    {DISPUTE_COMMENT_ROLE_LABELS[comment.authorRole]}
                  </span>
                </div>
                <span className="text-text-secondary text-sm">
                  {formatDateTime(comment.timestamp)}
                </span>
              </div>
              <p className="text-text-primary">{comment.content}</p>
            </div>
          ))}
        </div>
      )}

      <div className={cn("mt-4 p-4 rounded-xl", NEUMORPHIC_INSET)}>
        <p className="text-sm font-medium text-text-primary mb-1">
          Adding comments isn&apos;t available yet
        </p>
        <p className="text-text-secondary text-sm">
          To add more details to this case, send them to support in chat and they will attach
          them to your dispute.
        </p>
        <Link
          href={supportHref}
          className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <Icon path={ICON_PATHS.chat} size="sm" />
          Contact support
        </Link>
      </div>
    </div>
  );
}
