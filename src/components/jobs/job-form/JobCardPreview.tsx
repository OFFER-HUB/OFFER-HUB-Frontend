"use client";

import { OfferCard } from "@/components/marketplace/OfferCard";
import { MilestonePlanPreview } from "@/components/scope";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { endOfDayIso } from "@/lib/calendar-day";
import type { JobFormValues } from "@/lib/jobs/job-form.schema";
import { scopeSummary } from "@/lib/scope/scope-summary";
import { useAuthStore } from "@/stores/auth-store";

/** The marketplace card of the job being written, and its scope in one line. */
export function JobCardPreview({ values }: { values: JobFormValues }): React.JSX.Element {
  const user = useAuthStore((state) => state.user);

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
      <p className="mt-4 text-helper text-text-secondary">{scopeSummary(values, values.budget)}</p>
      <MilestonePlanPreview values={values} total={values.budget} />
    </div>
  );
}
