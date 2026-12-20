"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import type { DisputeInput } from "@/lib/signing/flows";
import { DisputeFeeNotice } from "@/components/disputes/DisputeFeeNotice";

export type DisputeReason = DisputeInput["reason"];

const REASON_LABELS: Record<DisputeReason, string> = {
  NOT_DELIVERED: "Work Not Delivered",
  QUALITY_ISSUE: "Quality Issue",
  OTHER: "Other Issue",
};

interface OpenDisputeModalProps {
  orderTitle: string;
  /** Shows what a full refund or release really pays after the contract fees. */
  orderAmount?: string;
  onClose: () => void;
  /** What the user wrote in an attempt that didn't finish. */
  draft?: DisputeInput;
  onSubmit: (input: DisputeInput) => void;
}

export function OpenDisputeModal({
  orderTitle,
  orderAmount,
  draft,
  onClose,
  onSubmit,
}: OpenDisputeModalProps): React.JSX.Element {
  const [reason, setReason] = useState<DisputeReason>(draft?.reason ?? "QUALITY_ISSUE");
  const [description, setDescription] = useState(draft?.description ?? "");
  const [error, setError] = useState("");
  const [showWarning, setShowWarning] = useState(false);

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();

    if (!showWarning) {
      setShowWarning(true);
      return;
    }

    if (description.trim().length < 20) {
      setError("Please provide at least 20 characters describing the issue");
      return;
    }

    onSubmit({ reason, description: description.trim() });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <Card className="relative z-10 w-full max-w-xl animate-scale-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
          aria-label="Close modal"
        >
          <Icon path={ICON_PATHS.close} size="md" />
        </button>

          <>
            <div className="mb-6">
              <div className="mb-3 inline-flex rounded-full border border-danger/20 bg-danger/10 px-3 py-1 text-xs font-semibold text-danger">
                Resolution Center
              </div>
              <h2 className="text-2xl font-bold text-text-primary">Open a Dispute</h2>
              <p className="mt-2 text-sm text-text-secondary">
                For order: <span className="font-semibold text-text-primary">{orderTitle}</span>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {!showWarning ? (
                <>
                  <div>
                    <label className="mb-3 block text-sm font-medium text-text-primary">
                      Dispute Reason
                    </label>
                    <div className={cn("rounded-2xl overflow-hidden", NEUMORPHIC_INSET)}>
                      <select
                        value={reason}
                        onChange={(e) => setReason(e.target.value as DisputeReason)}
                        className="w-full bg-transparent p-4 text-text-primary outline-none appearance-none cursor-pointer"
                      >
                        {Object.entries(REASON_LABELS).map(([val, label]) => (
                          <option key={val} value={val} className="bg-background text-text-primary">
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-text-primary">
                      Detailed Description
                    </label>
                    <div className={cn("rounded-2xl", NEUMORPHIC_INSET)}>
                      <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        rows={5}
                        placeholder="Please describe the issue in detail. What happened and why are you opening a dispute?"
                        className="w-full resize-none bg-transparent p-4 text-text-primary outline-none placeholder:text-text-secondary/60"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className={cn("p-5 rounded-2xl border-l-4 border-warning bg-warning/5")}>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
                      <Icon path={ICON_PATHS.alertCircle} size="sm" className="text-warning" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-text-primary mb-2">
                        Important Warning
                      </h3>
                      <p className="text-body text-text-primary mb-4">
                        Opening a dispute will freeze all funds related to this order. Our
                        arbitration team will review the case which may take up to 72 hours. Are you
                        sure you want to proceed?
                      </p>

                      <DisputeFeeNotice orderAmount={orderAmount} />

                      <div className={cn("p-4 rounded-xl", NEUMORPHIC_INSET)}>
                        <h4 className="text-sm font-medium text-text-primary mb-1">
                          Your Issue: {REASON_LABELS[reason]}
                        </h4>
                        <p className="text-helper text-text-secondary line-clamp-2 italic">
                          "{description}"
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error ? (
                <div className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</div>
              ) : null}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="tertiary"
                  onClick={showWarning ? () => setShowWarning(false) : onClose}
                >
                  {showWarning ? "Back to edit" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  iconLeft={showWarning ? <Icon path={ICON_PATHS.flag} size="sm" /> : undefined}
                  className={showWarning ? "text-danger hover:text-danger-hover" : undefined}
                >
                  {showWarning ? "Confirm & Open Dispute" : "Continue"}
                </Button>
              </div>
            </form>
          </>
      </Card>
    </div>
  );
}
