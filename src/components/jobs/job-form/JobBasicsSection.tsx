"use client";

import { useFormContext } from "react-hook-form";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { JOB_FORM_COPY, JOB_LIMITS } from "@/constants/job-form-copy";
import { SERVICE_CATEGORIES } from "@/constants/service-categories";
import { cn } from "@/lib/cn";
import type { JobFormValues } from "@/lib/jobs/job-form.schema";
import { inputClass, JobField, JobSection } from "./JobField";

export function JobBasicsSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const { register, watch, formState } = useFormContext<JobFormValues>();
  const { errors } = formState;
  const [title, category, description] = watch(["title", "category", "description"]);

  return (
    <JobSection number={1} title={JOB_FORM_COPY.sections.basics} disabled={disabled}>
      <JobField
        label={JOB_FORM_COPY.title.label}
        hint={JOB_FORM_COPY.title.hint}
        error={errors.title?.message}
        counter={`${title.length}/${JOB_LIMITS.title.max}`}
      >
        {(aria) => (
          <input
            {...aria}
            {...register("title")}
            type="text"
            placeholder={JOB_FORM_COPY.title.placeholder}
            className={inputClass(Boolean(errors.title))}
          />
        )}
      </JobField>
      <JobField label={JOB_FORM_COPY.category.label} error={errors.category?.message}>
        {(aria) => (
          <div className="relative">
            <select
              {...aria}
              {...register("category")}
              className={cn(
                inputClass(Boolean(errors.category)),
                "cursor-pointer appearance-none pr-10",
                !category && "text-text-secondary"
              )}
            >
              <option value="">{JOB_FORM_COPY.category.placeholder}</option>
              {SERVICE_CATEGORIES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <Icon
              path={ICON_PATHS.chevronDown}
              size="sm"
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
          </div>
        )}
      </JobField>
      <JobField
        label={JOB_FORM_COPY.description.label}
        hint={JOB_FORM_COPY.description.hint}
        error={errors.description?.message}
        counter={`${description.length}/${JOB_LIMITS.description.max}`}
      >
        {(aria) => (
          <textarea
            {...aria}
            {...register("description")}
            rows={6}
            className={cn(inputClass(Boolean(errors.description)), "resize-y")}
          />
        )}
      </JobField>
    </JobSection>
  );
}
