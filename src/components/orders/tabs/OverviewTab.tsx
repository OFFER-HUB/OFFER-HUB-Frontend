import { Card } from "@/components/ui/Card";
import { ClampedText } from "@/components/ui/ClampedText";
import { formatDate } from "@/lib/date-formatters";
import type { Order } from "@/types/order.types";

const HEADING = "text-body font-semibold text-text-primary";
const days = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

/** What both sides agreed on. */
export function OverviewTab({ order }: { order: Order }): React.JSX.Element {
  const { scope } = order;
  const description = order.description?.trim();
  const terms = scope
    ? [
        { label: "Delivery", value: days(scope.deliveryDays) },
        { label: "Change rounds", value: String(scope.revisionsIncluded) },
        { label: "Review window", value: days(scope.reviewDays) },
      ]
    : [];

  return (
    <Card className="space-y-6">
      {scope ? (
        <p className="text-helper text-text-secondary">{`Scope agreed on ${formatDate(scope.createdAt)}`}</p>
      ) : (
        <p className="rounded-xl bg-background p-4 text-body text-text-primary shadow-inset">
          This order was created before scopes were recorded.
        </p>
      )}

      {terms.length > 0 && (
        <dl className="grid grid-cols-3 gap-3">
          {terms.map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-surface p-3 shadow-small">
              <dt className="text-helper text-text-secondary">{label}</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {scope && scope.deliverables.length > 0 && (
        <section className="space-y-2">
          <h3 className={HEADING}>Deliverables</h3>
          <ul className="list-disc space-y-1 pl-5 text-body text-text-primary">
            {scope.deliverables.map((item, index) => (
              <li key={index} className="break-words">{item}</li>
            ))}
          </ul>
        </section>
      )}

      {scope?.formats && scope.formats.length > 0 && (
        <section className="space-y-2">
          <h3 className={HEADING}>File formats</h3>
          <ul className="flex flex-wrap gap-2" aria-label="File formats">
            {scope.formats.map((format) => (
              <li key={format} className="rounded-lg bg-background px-3 py-1 text-helper font-medium text-text-primary shadow-inset">
                {format}
              </li>
            ))}
          </ul>
        </section>
      )}

      {scope && scope.acceptanceCriteria.length > 0 && (
        <section className="space-y-2">
          <h3 className={HEADING}>Acceptance criteria</h3>
          <ol className="list-decimal space-y-1 pl-5 text-body text-text-primary">
            {scope.acceptanceCriteria.map(({ id, text }) => (
              <li key={id} className="break-words">{text}</li>
            ))}
          </ol>
        </section>
      )}

      <section className="space-y-2">
        <h3 className={HEADING}>Description</h3>
        {description ? (
          <ClampedText lines={6} moreLabel="Show more" lessLabel="Show less">{description}</ClampedText>
        ) : (
          <p className="text-body text-text-secondary">This order has no description.</p>
        )}
      </section>
    </Card>
  );
}
