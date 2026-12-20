"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { cn } from "@/lib/cn";
import { FieldError, inputClass } from "./FormParts";

/** The lists of a scope. Any form that holds them, for a job or a service, can use the field. */
export interface ScopeListValues {
  deliverables: { text: string }[];
  acceptanceCriteria: { text: string }[];
}

interface EditableListFieldProps {
  name: keyof ScopeListValues;
  copy: { label: string; item: string; placeholder: string; add: string; hint: string; full: string };
  /** Chips that add a ready-made line. */
  examples?: readonly string[];
  examplesLabel?: string;
}

const MAX = SCOPE_LIMITS.listItems;

function IconButton({
  label,
  path,
  ...props
}: { label: string; path: string } & React.ComponentProps<"button">): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-background hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
      {...props}
    >
      <Icon path={path} size="sm" />
    </button>
  );
}

/** A list of one-line texts to add, edit, reorder and remove, all with the keyboard. Needs a FormProvider. */
export function EditableListField({ name, copy, examples = [], examplesLabel }: EditableListFieldProps): React.JSX.Element {
  const id = useId();
  const { register, control, watch, getValues, setValue, trigger, formState } = useFormContext<ScopeListValues>();
  const { fields, append, insert, move, remove } = useFieldArray({ control, name });
  const list = useRef<HTMLOListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState("");

  const errors = formState.errors[name];
  const listError = errors?.root?.message ?? errors?.message;
  const isFull = fields.length >= MAX;
  const texts = watch(name).map(({ text }) => text.trim());
  const itemName = copy.item.toLowerCase();

  // The row only exists, or is only in its new place, after the next render
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    const selector = focusNext.current;
    if (!selector) return;
    focusNext.current = null;
    const target = list.current?.querySelector<HTMLElement>(selector);
    (target ?? addButton.current)?.focus();
  });

  const inputOf = (index: number): string => `[data-row="${index}"] input`;

  function addAfter(index: number): void {
    if (isFull) return;
    focusNext.current = inputOf(index + 1);
    insert(index + 1, { text: "" }, { shouldFocus: false });
  }

  function moveTo(from: number, to: number): void {
    if (to < 0 || to >= fields.length) return;
    const direction = to < from ? "up" : "down";
    const isEnd = to === 0 || to === fields.length - 1;
    // At either end the arrow that was used is disabled, so focus goes to the text
    focusNext.current = isEnd ? inputOf(to) : `[data-row="${to}"] [data-move="${direction}"]`;
    move(from, to);
    setAnnouncement(`${copy.item} moved to position ${to + 1}`);
  }

  function removeAt(index: number): void {
    focusNext.current = inputOf(Math.max(index - 1, 0));
    remove(index);
    setAnnouncement(`${copy.item} removed`);
    if (fields.length === 1) void trigger(name);
  }

  function addExample(text: string): void {
    const empty = getValues(name).findIndex((item) => item.text.trim() === "");
    if (empty === -1) append({ text }, { shouldFocus: false });
    else setValue(`${name}.${empty}.text`, text, { shouldValidate: true, shouldDirty: true });
    setAnnouncement(`${copy.item} added: ${text}`);
  }

  /** Several lines pasted at once become several items, up to the maximum. */
  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>, index: number): void {
    const pasted = event.clipboardData
      .getData("text")
      .split(/\r?\n/)
      .map((text) => text.replace(/^\s*([-*•]|\d+[.)])\s+/, "").trim())
      .filter(Boolean);
    if (pasted.length < 2) return;
    event.preventDefault();
    const isEmpty = getValues(`${name}.${index}.text`).trim() === "";
    const rest = isEmpty ? pasted.slice(1) : pasted;
    if (isEmpty) setValue(`${name}.${index}.text`, pasted[0], { shouldDirty: true });
    const added = rest.slice(0, MAX - fields.length).map((text) => ({ text }));
    if (added.length > 0) insert(index + 1, added, { shouldFocus: false });
    void trigger(name);
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
      <p id={`${id}-label`} className="text-body font-semibold text-text-primary">{copy.label}</p>
      <p id={`${id}-hint`} className="mt-1 text-helper text-text-secondary">{copy.hint}</p>

      <ol ref={list} className="mt-3 space-y-2">
        {fields.map((field, index) => {
          const error = errors?.[index]?.text?.message;
          const errorId = `${id}-error-${index}`;
          return (
            <li key={field.id} data-row={index}>
              <div className="flex flex-wrap items-center justify-end gap-x-1 sm:flex-nowrap">
                <input
                  {...register(`${name}.${index}.text`)}
                  type="text"
                  aria-label={`${copy.item} ${index + 1}`}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  placeholder={copy.placeholder}
                  className={inputClass(Boolean(error))}
                  onPaste={(event) => handlePaste(event, index)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    // Enter would send the whole form
                    event.preventDefault();
                    addAfter(index);
                  }}
                />
                <IconButton
                  label={`Move ${itemName} ${index + 1} up`}
                  path={ICON_PATHS.arrowUp}
                  data-move="up"
                  disabled={index === 0}
                  onClick={() => moveTo(index, index - 1)}
                />
                <IconButton
                  label={`Move ${itemName} ${index + 1} down`}
                  path={ICON_PATHS.arrowDown}
                  data-move="down"
                  disabled={index === fields.length - 1}
                  onClick={() => moveTo(index, index + 1)}
                />
                <IconButton
                  label={`Remove ${itemName} ${index + 1}`}
                  path={ICON_PATHS.close}
                  onClick={() => removeAt(index)}
                />
              </div>
              {error && (
                <div className="mt-1">
                  <FieldError id={errorId}>{error}</FieldError>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {listError && (
        <div className="mt-2">
          <FieldError>{listError}</FieldError>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          ref={addButton}
          type="button"
          variant="secondary"
          size="sm"
          className="min-h-11"
          iconLeft={<Icon path={ICON_PATHS.plus} size="sm" />}
          disabled={isFull}
          onClick={() => addAfter(fields.length - 1)}
        >
          {copy.add}
        </Button>
        {isFull && <p className="text-helper text-text-secondary">{copy.full}</p>}
      </div>

      {examples.length > 0 && (
        <div className="mt-4">
          <p className="text-helper text-text-secondary">{examplesLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {examples.map((example) => {
              const isUsed = texts.includes(example);
              return (
                <button
                  key={example}
                  type="button"
                  disabled={isUsed || (isFull && !texts.includes(""))}
                  onClick={() => addExample(example)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full bg-surface px-4 text-left text-helper text-text-primary shadow-small transition-shadow",
                    "hover:text-primary active:shadow-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    "disabled:cursor-not-allowed disabled:text-text-secondary disabled:shadow-inset"
                  )}
                >
                  {example}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <p aria-live="polite" className="sr-only">{announcement}</p>
    </div>
  );
}
