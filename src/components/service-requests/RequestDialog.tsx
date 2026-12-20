"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { useFocusTrapModal } from "@/hooks/useFocusTrapModal";

interface RequestDialogProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** A request is being sent, so it can't be closed. */
  isBusy?: boolean;
  children: React.ReactNode;
}

/** The dialog of every step of a service request. The whole screen on phones. Render it only while open. */
export function RequestDialog({ title, subtitle, onClose, isBusy = false, children }: RequestDialogProps): React.JSX.Element {
  const titleId = useId();
  const { dialogRef } = useFocusTrapModal({ isOpen: true, onClose, isBlocking: isBusy });

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-stretch justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={isBusy ? undefined : onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full overflow-y-auto bg-surface p-6 shadow-raised outline-none sm:max-h-[90dvh] sm:max-w-[560px] sm:rounded-2xl"
      >
        <h2 id={titleId} className="text-title font-bold text-text-primary">{title}</h2>
        {subtitle && <p className="mt-1 text-helper text-text-secondary">{subtitle}</p>}
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

/** The buttons at the end of a dialog: stacked on phones, with the main one on top. */
export function DialogActions({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{children}</div>;
}

/** Sunken text box with its label, a hint or an error, and a counter. */
export function TextArea({
  label,
  hint,
  error,
  value,
  maxLength,
  rows = 5,
  placeholder,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  error?: string | null;
  value: string;
  maxLength: number;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}): React.JSX.Element {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-body font-semibold text-text-primary">{label}</label>
      <textarea
        id={id}
        value={value}
        maxLength={maxLength}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint`}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full resize-none rounded-xl bg-background px-4 py-3 text-body text-text-primary shadow-inset outline-none placeholder:text-text-secondary focus:ring-2 focus:ring-primary disabled:opacity-60"
      />
      <div className="mt-1 flex justify-between gap-3 text-helper">
        <p id={`${id}-hint`} role={error ? "alert" : undefined} className={error ? "text-danger" : "text-text-secondary"}>
          {error ?? hint}
        </p>
        <span className="shrink-0 text-text-secondary">{`${value.length}/${maxLength}`}</span>
      </div>
    </div>
  );
}
