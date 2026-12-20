import { useId, type ReactNode } from "react";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/** What an input needs to be tied to its label, hint and error. */
export interface FieldAria {
  id: string;
  "aria-describedby": string;
  "aria-invalid": true | undefined;
}

export const inputClass = (hasError: boolean): string =>
  cn(
    "min-h-11 w-full rounded-xl bg-background px-4 py-2.5 text-body text-text-primary shadow-inset outline-none",
    "placeholder:text-text-secondary focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70",
    hasError && "ring-2 ring-danger"
  );

export function FieldError({ id, children }: { id?: string; children: ReactNode }): React.JSX.Element {
  return (
    <p id={id} role="alert" className="flex items-start gap-1 text-helper text-danger">
      <Icon path={ICON_PATHS.alertCircle} size="sm" className="mt-px shrink-0" />
      {children}
    </p>
  );
}

interface JobFieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** "24/120" */
  counter?: string;
  children: (aria: FieldAria) => ReactNode;
}

export function JobField({ label, hint, error, counter, children }: JobFieldProps): React.JSX.Element {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-body font-semibold text-text-primary">{label}</label>
      {children({ id, "aria-describedby": `${id}-text`, "aria-invalid": error ? true : undefined })}
      <div className="mt-1 flex justify-between gap-3 text-helper">
        <div id={`${id}-text`} className="min-w-0">
          {error ? <FieldError>{error}</FieldError> : <p className="text-text-secondary">{hint}</p>}
        </div>
        {counter && <span aria-hidden="true" className="shrink-0 text-text-secondary">{counter}</span>}
      </div>
    </div>
  );
}

/** A numbered card of the form. */
export function JobSection({
  number,
  title,
  disabled,
  children,
}: {
  number: number;
  title: string;
  disabled: boolean;
  children: ReactNode;
}): React.JSX.Element {
  return (
    <fieldset disabled={disabled} className="min-w-0 rounded-2xl bg-surface p-4 shadow-raised workspace:p-6">
      {/* A floated legend stays inside the card instead of on its border */}
      <legend className="float-left mb-5 flex w-full items-center gap-3 text-title font-semibold text-text-primary">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-helper text-primary shadow-inset"
        >
          {number}
        </span>
        {title}
      </legend>
      <div className="clear-both space-y-5">{children}</div>
    </fieldset>
  );
}
