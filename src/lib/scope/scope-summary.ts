import { SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { reviewDaysFor } from "@/lib/scope/scope.schema";

interface ScopeValues {
  deliverables: { text: string }[];
  acceptanceCriteria: { text: string }[];
  revisionsIncluded: number;
}

const count = (total: number, one: string, many: string): string => `${total} ${total === 1 ? one : many}`;
const filled = (items: { text: string }[]): number =>
  items.filter(({ text }) => text.trim().length >= SCOPE_LIMITS.line.min).length;

/** The scope in one line, for the preview of a card. */
export function scopeSummary(values: ScopeValues, amount: string): string {
  return [
    count(filled(values.deliverables), "deliverable", "deliverables"),
    count(filled(values.acceptanceCriteria), "acceptance criterion", "acceptance criteria"),
    count(values.revisionsIncluded, "revision round", "revision rounds"),
    `${reviewDaysFor(amount)} days to review`,
  ].join(" · ");
}
