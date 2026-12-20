"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";

interface DisputeFormActionsProps {
  cancelHref: string;
  isSubmitting: boolean;
  hasPendingEvidence: boolean;
  submitError?: string;
}

/** Submit error, upload warning and footer buttons of the dispute form. */
export function DisputeFormActions({
  cancelHref,
  isSubmitting,
  hasPendingEvidence,
  submitError,
}: DisputeFormActionsProps): React.JSX.Element {
  return (
    <>
      {submitError && (
        <p className="text-error text-sm text-center">{submitError}</p>
      )}

      <div className="flex items-center justify-end gap-4">
        {hasPendingEvidence && (
          <p className="text-sm text-text-secondary">
            Wait for uploads to complete before submitting.
          </p>
        )}
        <Link
          href={cancelHref}
          className={cn(
            "px-6 py-3 rounded-xl font-medium",
            "text-text-secondary hover:text-text-primary",
            "transition-colors"
          )}
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSubmitting || hasPendingEvidence}
          className={cn(
            "px-8 py-3 rounded-xl font-semibold",
            "bg-primary text-white",
            "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
            "hover:bg-primary-hover hover:shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]",
            "active:shadow-[inset_4px_4px_8px_rgba(0,0,0,0.1)]",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "transition-all duration-200 cursor-pointer"
          )}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Submitting...
            </span>
          ) : (
            "Submit Dispute"
          )}
        </button>
      </div>
    </>
  );
}
