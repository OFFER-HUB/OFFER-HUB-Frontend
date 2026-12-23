"use client";

import { useId } from "react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { MILESTONE_FORM_COPY as COPY } from "@/constants/milestone-copy";
import { cn } from "@/lib/cn";
import { formatUsdc } from "@/lib/money";
import {
  MILESTONE_LIMITS,
  canPayInMilestones,
  emptyMilestoneRow,
  fromCents,
  milestoneProgress,
  type MilestoneRow,
} from "@/lib/scope/milestones";
import { AmountInput } from "./ScopeTerms";
import { Field, FieldError, inputClass } from "./FormParts";

/** What a form needs to hold a milestone plan, for a job (`budget`) or a service (`price`). */
export interface MilestoneFormValues {
  payInMilestones: boolean;
  milestones: MilestoneRow[];
  acceptanceCriteria: { text: string }[];
  budget?: string;
  price?: string;
}

const CHIP = "min-h-9 rounded-xl px-3 py-1.5 text-helper font-semibold transition-shadow disabled:cursor-not-allowed disabled:opacity-50";
const CHIP_IDLE = "bg-surface text-text-primary shadow-small";
const CHIP_ON = "bg-primary text-white shadow-small";

/**
 * The plan of an order paid in milestones (OFFER-HUB-API#500): only offered
 * for a total of 500.00 or more, off by default. Every criterion goes to one
 * milestone, and the amounts add up to the total. Needs a FormProvider.
 */
export function MilestonesField({ totalName }: { totalName: "budget" | "price" }): React.JSX.Element {
  const id = useId();
  const { control, register, watch, formState, trigger } = useFormContext<MilestoneFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "milestones" });
  const total = watch(totalName) ?? "";
  const isOn = watch("payInMilestones");
  const rows = watch("milestones");
  const criteria = watch("acceptanceCriteria").map(({ text }) => text.trim());

  if (!canPayInMilestones(total)) {
    return <p className="rounded-xl bg-background px-4 py-3 text-helper text-text-secondary shadow-inset">{COPY.unavailable}</p>;
  }

  const errors = formState.errors.milestones;
  const planError = errors?.root?.message ?? errors?.message;
  const { assignedCents, totalCents, unassigned } = milestoneProgress(rows, total, criteria.length);
  const gap = totalCents - assignedCents;
  const ownerOf = (criterion: number): number => rows.findIndex((row) => row.criteriaIndexes.includes(criterion));
  const isFull = fields.length >= MILESTONE_LIMITS.count.max;

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} className="space-y-4">
      <Controller
        control={control}
        name="payInMilestones"
        render={({ field }) => (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              role="switch"
              aria-checked={field.value}
              checked={field.value}
              onBlur={field.onBlur}
              onChange={(event) => {
                field.onChange(event.target.checked);
                if (event.target.checked && fields.length === 0) append([emptyMilestoneRow(), emptyMilestoneRow()]);
              }}
              className="mt-1 size-5 shrink-0 cursor-pointer accent-primary"
            />
            <span>
              <span id={`${id}-label`} className="block text-body font-semibold text-text-primary">{COPY.label}</span>
              <span id={`${id}-hint`} className="block text-helper text-text-secondary">{COPY.hint}</span>
            </span>
          </label>
        )}
      />

      {isOn && (
        <>
          {/* The rules are about the whole plan, so leaving any of its fields checks all of it */}
          <ol className="space-y-3" onBlur={() => void trigger("milestones")}>
            {fields.map((field, index) => {
              const rowErrors = errors?.[index];
              const criteriaError = rowErrors?.criteriaIndexes?.message ?? rowErrors?.criteriaIndexes?.root?.message;
              return (
                <li key={field.id} className="space-y-4 rounded-2xl bg-background p-4 shadow-inset">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-body font-semibold text-text-primary">{COPY.item(index + 1)}</p>
                    <button
                      type="button"
                      aria-label={COPY.remove(index + 1)}
                      disabled={fields.length <= MILESTONE_LIMITS.count.min}
                      onClick={() => remove(index)}
                      className="flex size-11 items-center justify-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Icon path={ICON_PATHS.close} size="sm" />
                    </button>
                  </div>
                  <Field label={COPY.title.label} error={rowErrors?.title?.message}>
                    {(aria) => (
                      <input
                        {...aria}
                        {...register(`milestones.${index}.title`)}
                        type="text"
                        placeholder={COPY.title.placeholder}
                        className={inputClass(Boolean(rowErrors?.title))}
                      />
                    )}
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={COPY.amount.label} error={rowErrors?.amount?.message}>
                      {(aria) => (
                        <AmountInput {...aria} {...register(`milestones.${index}.amount`)} hasError={Boolean(rowErrors?.amount)} />
                      )}
                    </Field>
                    <Field label={COPY.dueInDays.label} hint={COPY.dueInDays.hint} error={rowErrors?.dueInDays?.message}>
                      {(aria) => (
                        <input
                          {...aria}
                          {...register(`milestones.${index}.dueInDays`)}
                          type="text"
                          inputMode="numeric"
                          placeholder="7"
                          className={inputClass(Boolean(rowErrors?.dueInDays))}
                        />
                      )}
                    </Field>
                  </div>
                  <Controller
                    control={control}
                    name={`milestones.${index}.criteriaIndexes`}
                    render={({ field: { value, onChange } }) => (
                      <div role="group" aria-label={`${COPY.criteria.label}, ${COPY.item(index + 1).toLowerCase()}`}>
                        <p className="mb-2 text-body font-semibold text-text-primary">{COPY.criteria.label}</p>
                        {criteria.every((text) => text === "") ? (
                          <p className="text-helper text-text-secondary">{COPY.criteria.empty}</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {criteria.map((text, criterion) => {
                              if (text === "") return null;
                              const owner = ownerOf(criterion);
                              const isMine = value.includes(criterion);
                              const isTaken = owner !== -1 && owner !== index;
                              return (
                                <button
                                  key={criterion}
                                  type="button"
                                  aria-pressed={isMine}
                                  disabled={isTaken}
                                  title={isTaken ? COPY.criteria.takenBy(owner + 1) : undefined}
                                  className={cn(CHIP, isMine ? CHIP_ON : CHIP_IDLE)}
                                  onClick={() => {
                                    onChange(isMine ? value.filter((c) => c !== criterion) : [...value, criterion]);
                                    if (formState.isSubmitted) void trigger("milestones");
                                  }}
                                >
                                  {text}
                                  {isTaken && <span className="sr-only"> ({COPY.criteria.takenBy(owner + 1)})</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {criteriaError && (
                          <div className="mt-2">
                            <FieldError>{criteriaError}</FieldError>
                          </div>
                        )}
                      </div>
                    )}
                  />
                </li>
              );
            })}
          </ol>

          <div aria-live="polite" className="space-y-1 text-helper">
            <p className="font-semibold text-text-primary">
              {COPY.assigned(formatUsdc(fromCents(assignedCents)), formatUsdc(fromCents(totalCents)))}
              {gap !== 0 && (
                <span className={cn("ml-2", gap < 0 ? "text-danger" : "text-text-secondary")}>
                  {gap > 0 ? COPY.left(formatUsdc(fromCents(gap))) : COPY.over(formatUsdc(fromCents(-gap)))}
                </span>
              )}
            </p>
            {unassigned.length > 0 && <p className="text-text-secondary">{COPY.unassigned(unassigned.length)}</p>}
          </div>
          {planError && <FieldError>{planError}</FieldError>}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-11"
              iconLeft={<Icon path={ICON_PATHS.plus} size="sm" />}
              disabled={isFull}
              onClick={() => append(emptyMilestoneRow(), { shouldFocus: false })}
            >
              {COPY.add}
            </Button>
            {isFull && <p className="text-helper text-text-secondary">{COPY.full}</p>}
          </div>
        </>
      )}
    </div>
  );
}
