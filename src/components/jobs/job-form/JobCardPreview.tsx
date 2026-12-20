"use client";

import { OfferCard } from "@/components/marketplace/OfferCard";
import { JOB_FORM_COPY, JOB_LIMITS } from "@/constants/job-form-copy";
import { endOfDayIso } from "@/lib/calendar-day";
import { reviewDaysFor, type JobFormValues } from "@/lib/jobs/job-form.schema";
import { useAuthStore } from "@/stores/auth-store";

const count = (total: number, one: string, many: string): string => `${total} ${total === 1 ? one : many}`;
const filled = (items: { text: string }[]): number => items.filter(({ text }) => text.trim().length >= JOB_LIMITS.line.min).length;

/** The marketplace card of the job being written, and its scope in one line. */
export function JobCardPreview({ values }: { values: JobFormValues }): React.JSX.Element {
  const user = useAuthStore((state) => state.user);
  const scope = [
    count(filled(values.deliverables), "deliverable", "deliverables"),
    count(filled(values.acceptanceCriteria), "acceptance criterion", "acceptance criteria"),
    count(values.revisionsIncluded, "revision round", "revision rounds"),
    `${reviewDaysFor(values.budget)} days to review`,
  ];

  return (
    <div>
      <OfferCard
        isPreview
        offer={{
          id: "preview",
          userId: user?.id ?? "",
          title: values.title.trim() || JOB_FORM_COPY.preview.jobTitle,
          description: values.description.trim() || JOB_FORM_COPY.preview.description,
          category: values.category || JOB_FORM_COPY.category.label,
          budget: values.budget.trim(),
          deadline: values.deadline && endOfDayIso(values.deadline),
          status: "ACTIVE",
          createdAt: "",
          applicantsCount: 0,
          attachments: [],
          user: {
            id: user?.id ?? "",
            username: user?.username,
            firstName: user?.firstName,
            lastName: user?.lastName,
            avatarUrl: user?.avatarUrl,
          },
        }}
      />
      <p className="mt-4 text-helper text-text-secondary">{scope.join(" · ")}</p>
    </div>
  );
}
