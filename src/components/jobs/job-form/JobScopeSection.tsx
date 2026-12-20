"use client";

import { useFormContext } from "react-hook-form";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import type { OfferCategory } from "@/lib/api/offers";
import { CRITERIA_EXAMPLES } from "@/lib/jobs/criteria-examples";
import type { JobFormValues } from "@/lib/jobs/job-form.schema";
import { EditableListField } from "./EditableListField";
import { JobSection } from "./JobField";

export function JobScopeSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const category = useFormContext<JobFormValues>().watch("category");
  return (
    <JobSection number={2} title={`${JOB_FORM_COPY.sections.scope}: ${JOB_FORM_COPY.scopeIntro.toLowerCase()}`} disabled={disabled}>
      <EditableListField name="deliverables" copy={JOB_FORM_COPY.deliverables} />
      <EditableListField
        name="acceptanceCriteria"
        copy={JOB_FORM_COPY.criteria}
        examples={CRITERIA_EXAMPLES[category as OfferCategory] ?? CRITERIA_EXAMPLES.OTHER}
        examplesLabel={JOB_FORM_COPY.examples}
      />
    </JobSection>
  );
}
