"use client";

import { Controller, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { SCOPE_COPY, SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { cn } from "@/lib/cn";
import { reviewDaysFor } from "@/lib/scope/scope.schema";
import { inputClass } from "./FormParts";

/** An input for an amount in USDC. Takes what `register` and `Field` give. */
export function AmountInput({ hasError, ...props }: { hasError: boolean } & React.ComponentProps<"input">): React.JSX.Element {
  return (
    <div className="relative">
      <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-body text-text-secondary">$</span>
      <input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="300.00"
        className={cn(inputClass(hasError), "pl-8 pr-16")}
      />
      <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-helper text-text-secondary">USDC</span>
    </div>
  );
}

/** The stepper of `revisionsIncluded`. Needs a FormProvider. */
export function RevisionsField({ hint }: { hint: string }): React.JSX.Element {
  const { control } = useFormContext<{ revisionsIncluded: number }>();
  const { label, less, more } = SCOPE_COPY.revisions;
  return (
    <Controller
      control={control}
      name="revisionsIncluded"
      render={({ field: { value, onChange } }) => (
        <div role="group" aria-label={label}>
          <p className="mb-2 text-body font-semibold text-text-primary">{label}</p>
          <div className="flex items-center gap-3">
            <Button type="button" variant="secondary" aria-label={less} disabled={value <= 0} onClick={() => onChange(value - 1)}>−</Button>
            <output aria-live="polite" className="min-w-11 rounded-xl bg-background px-4 py-2.5 text-center text-body font-semibold text-text-primary shadow-inset">
              {value}
            </output>
            <Button
              type="button"
              variant="secondary"
              aria-label={more}
              disabled={value >= SCOPE_LIMITS.revisions.max}
              onClick={() => onChange(value + 1)}
            >
              +
            </Button>
          </div>
          <p className="mt-1 text-helper text-text-secondary">{hint}</p>
        </div>
      )}
    />
  );
}

/** How long the client has to review, which follows from the amount and can't be edited. */
export function ReviewWindow({ amount, hint }: { amount: string; hint: (days: number) => string }): React.JSX.Element {
  const days = reviewDaysFor(amount);
  return (
    <div>
      <p className="mb-2 text-body font-semibold text-text-primary">{SCOPE_COPY.review.label}</p>
      <p aria-live="polite" className="rounded-xl bg-background px-4 py-2.5 text-body font-semibold text-text-primary shadow-inset">
        {SCOPE_COPY.review.value(days)}
      </p>
      <p className="mt-1 text-helper text-text-secondary">{hint(days)}</p>
    </div>
  );
}
