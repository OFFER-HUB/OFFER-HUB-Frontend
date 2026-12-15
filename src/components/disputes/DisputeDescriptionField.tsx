"use client";

import { cn } from "@/lib/cn";
import { DISPUTE_DESCRIPTION_MIN_LENGTH } from "@/lib/disputes/helpers";
import { NEUMORPHIC_CARD, NEUMORPHIC_INSET } from "@/lib/styles";

interface DisputeDescriptionFieldProps {
  value: string;
  onChange: (description: string) => void;
  error?: string;
}

/** "Describe Your Issue" textarea with the character counter. */
export function DisputeDescriptionField({
  value,
  onChange,
  error,
}: DisputeDescriptionFieldProps): React.JSX.Element {
  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Describe Your Issue</h2>
      <div className={cn("rounded-xl", NEUMORPHIC_INSET)}>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Please provide a detailed description of your dispute. Include relevant dates, communications, and any attempts made to resolve the issue directly..."
          rows={6}
          className={cn(
            "w-full p-4 bg-transparent resize-none",
            "text-text-primary placeholder:text-text-secondary/60",
            "outline-none"
          )}
        />
      </div>
      <div className="flex justify-between mt-2">
        {error ? (
          <p className="text-error text-sm">{error}</p>
        ) : (
          <p className="text-text-secondary text-sm">
            Minimum {DISPUTE_DESCRIPTION_MIN_LENGTH} characters required
          </p>
        )}
        <p className="text-text-secondary text-sm">{value.length} characters</p>
      </div>
    </div>
  );
}
