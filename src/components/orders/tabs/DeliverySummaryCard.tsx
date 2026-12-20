import { Card } from "@/components/ui/Card";
import { ClampedText } from "@/components/ui/ClampedText";
import { CopyValue } from "@/components/ui/CopyValue";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatFileSize } from "@/lib/attachment-files";
import { formatDateTime } from "@/lib/date-formatters";
import type { Delivery, DeliveryItem } from "@/types/delivery.types";

const isWebLink = (url: string | undefined): url is string => /^https?:\/\//i.test(url ?? "");
const ROW = "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-background px-4 py-2 text-body text-text-primary shadow-inset";

function ItemRow({ item }: { item: DeliveryItem }): React.JSX.Element {
  const icon = item.kind === "LINK" ? ICON_PATHS.externalLink : item.kind === "PREVIEW" ? ICON_PATHS.eye : ICON_PATHS.folder;
  return (
    <li className={ROW}>
      <Icon path={icon} size="sm" className="shrink-0 text-text-secondary" />
      {item.kind === "LINK" && isWebLink(item.url) ? (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-0 items-center break-all font-semibold text-primary hover:underline"
        >
          {item.name}
        </a>
      ) : (
        <span className="min-w-0 break-all">{item.name}</span>
      )}
      {item.size !== null && <span className="text-helper text-text-secondary">{formatFileSize(item.size)}</span>}
      {item.sha256 && <CopyValue label="sha256" value={item.sha256} />}
    </li>
  );
}

/** What one delivery has: its note, what it includes and how it meets the criteria. The files open from the Files tab. */
export function DeliverySummaryCard({ delivery }: { delivery: Delivery }): React.JSX.Element {
  const title = `Delivery #${delivery.number}`;
  return (
    <Card as="article" aria-label={title} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-title font-bold text-text-primary">{title}</h3>
          <p className="text-helper text-text-secondary">{formatDateTime(delivery.submittedAt)}</p>
        </div>
        <StatusBadge kind="delivery" status={delivery.status} />
      </div>
      <ClampedText lines={6} moreLabel="Show more" lessLabel="Show less">{delivery.note}</ClampedText>
      {delivery.items.length > 0 && (
        <ul aria-label="Files and links" className="space-y-2">
          {delivery.items.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ul>
      )}
      {delivery.criteria.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-body font-semibold text-text-primary">Acceptance criteria</h4>
          <ul className="space-y-2">
            {delivery.criteria.map((criterion) => (
              <li key={criterion.criterionId} className="text-body text-text-primary">
                <span className="break-words">{criterion.text ?? "Criterion no longer in the scope"}</span>
                <span className={criterion.clientFlagged ? "text-tone-warning-fg" : "text-text-secondary"}>
                  {criterion.clientFlagged ? " · Changes requested" : criterion.sellerChecked ? " · Done" : " · Not marked as done"}
                </span>
                {criterion.clientComment && (
                  <p className="mt-1 break-words rounded-xl bg-background px-4 py-2 shadow-inset">{criterion.clientComment}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  );
}
