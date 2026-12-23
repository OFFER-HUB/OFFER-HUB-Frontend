import { MILESTONE_FORM_COPY as COPY } from "@/constants/milestone-copy";
import { formatUsdc } from "@/lib/money";
import { toMilestonesPayload, type MilestoneRow } from "@/lib/scope/milestones";

/** The milestones of the job or service being written, as the preview lists them. Nothing while the plan is off. */
export function MilestonePlanPreview({
  values,
  total,
}: {
  values: { payInMilestones: boolean; milestones: MilestoneRow[] };
  total: string;
}): React.JSX.Element | null {
  const plan = toMilestonesPayload(values, total);
  if (plan.length === 0) return null;
  return (
    <div className="mt-4 rounded-xl bg-background p-3 shadow-inset">
      <p className="text-helper font-semibold text-text-primary">{COPY.preview.heading}</p>
      <ol className="mt-1 space-y-0.5 text-helper text-text-secondary">
        {plan.map((m, index) => (
          <li key={m.ref}>
            {COPY.preview.row(index + 1, m.title, Number.isFinite(Number(m.amount)) ? formatUsdc(m.amount) : "—", m.dueInDays || 0)}
          </li>
        ))}
      </ol>
    </div>
  );
}
