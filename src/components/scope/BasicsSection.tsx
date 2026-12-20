"use client";

import { useFormContext } from "react-hook-form";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { SCOPE_COPY, SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { SERVICE_CATEGORIES } from "@/constants/service-categories";
import { cn } from "@/lib/cn";
import { Field, FormSection, inputClass } from "./FormParts";

interface BasicsValues {
  title: string;
  category: string;
  description: string;
}

interface BasicsSectionProps {
  heading: string;
  copy: {
    title: { label: string; placeholder: string; hint: string };
    description: { label: string; hint: string };
  };
  disabled: boolean;
}

/** Title, category and description. Needs a FormProvider with those fields. */
export function BasicsSection({ heading, copy, disabled }: BasicsSectionProps): React.JSX.Element {
  const { register, watch, formState } = useFormContext<BasicsValues>();
  const { errors } = formState;
  const [title, category, description] = watch(["title", "category", "description"]);

  return (
    <FormSection number={1} title={heading} disabled={disabled}>
      <Field
        label={copy.title.label}
        hint={copy.title.hint}
        error={errors.title?.message}
        counter={`${title.length}/${SCOPE_LIMITS.title.max}`}
      >
        {(aria) => (
          <input
            {...aria}
            {...register("title")}
            type="text"
            placeholder={copy.title.placeholder}
            className={inputClass(Boolean(errors.title))}
          />
        )}
      </Field>
      <Field label={SCOPE_COPY.category.label} error={errors.category?.message}>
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
              <option value="">{SCOPE_COPY.category.placeholder}</option>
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
      </Field>
      <Field
        label={copy.description.label}
        hint={copy.description.hint}
        error={errors.description?.message}
        counter={`${description.length}/${SCOPE_LIMITS.description.max}`}
      >
        {(aria) => (
          <textarea
            {...aria}
            {...register("description")}
            rows={6}
            className={cn(inputClass(Boolean(errors.description)), "resize-y")}
          />
        )}
      </Field>
    </FormSection>
  );
}
