"use client";

import { cn } from "@/lib/cn";
import { NEUMORPHIC_CARD } from "@/lib/styles";
import { DISPUTE_REASONS, type DisputeReason } from "@/types/dispute.types";

interface DisputeReasonPickerProps {
  value: DisputeReason | "";
  onChange: (reason: DisputeReason) => void;
  error?: string;
}

/** "Reason for Dispute" radio grid, shared by both sides. */
export function DisputeReasonPicker({
  value,
  onChange,
  error,
}: DisputeReasonPickerProps): React.JSX.Element {
  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Reason for Dispute</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {DISPUTE_REASONS.map((reason) => (
          <label
            key={reason.value}
            className={cn(
              "flex flex-col p-4 rounded-xl cursor-pointer",
              "transition-all duration-200",
              value === reason.value
                ? "bg-primary/10 shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]"
                : "bg-background hover:bg-background/80"
            )}
          >
            <div className="flex items-center gap-3">
              <input
                type="radio"
                name="reason"
                value={reason.value}
                checked={value === reason.value}
                onChange={(event) => onChange(event.target.value as DisputeReason)}
                className="w-4 h-4 text-primary accent-primary"
              />
              <span className="text-text-primary font-medium">{reason.label}</span>
            </div>
            <p className="text-text-secondary text-sm mt-2 ml-7">{reason.description}</p>
          </label>
        ))}
      </div>
      {error && <p className="text-error text-sm mt-2">{error}</p>}
    </div>
  );
}
