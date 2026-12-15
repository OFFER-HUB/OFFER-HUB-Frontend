"use client";

import { Suspense } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { EvidenceUploader } from "@/components/disputes/EvidenceUploader";
import { DisputeDescriptionField } from "@/components/disputes/DisputeDescriptionField";
import { DisputeFormActions } from "@/components/disputes/DisputeFormActions";
import { DisputeFormSkeleton } from "@/components/disputes/DisputeFormSkeleton";
import { DisputeOrderSelector } from "@/components/disputes/DisputeOrderSelector";
import { DisputeReasonPicker } from "@/components/disputes/DisputeReasonPicker";
import { useDisputeForm } from "@/hooks/useDisputeForm";
import { ICON_BUTTON } from "@/lib/styles";

function FreelancerNewDisputeScreen(): React.JSX.Element {
  const form = useDisputeForm({
    openedBy: "SELLER",
    orderRole: "seller",
    orderParamKeys: ["orderId", "order"],
    redirectTo: "/app/freelancer/disputes?created=true",
    mode: "freelancer",
  });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 mb-4 shrink-0">
        <Link href="/app/freelancer/disputes" className={ICON_BUTTON}>
          <Icon path={ICON_PATHS.chevronLeft} size="md" className="text-text-primary" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Open a Dispute</h1>
          <p className="text-text-secondary mt-1">
            Submit a dispute for a service or payment issue
          </p>
        </div>
      </div>

      <div
        className={cn(
          "flex-1 min-h-0 overflow-y-auto rounded-2xl",
          "bg-white p-4 sm:p-6",
          "shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]"
        )}
      >
        <form onSubmit={form.submit} className="max-w-3xl mx-auto space-y-6">
          <DisputeOrderSelector
            orders={form.eligibleOrders}
            isLoading={form.ordersLoading}
            selectedId={form.orderId}
            onSelect={form.setOrderId}
            error={form.errors.order}
            showClientName
          />

          <DisputeReasonPicker
            value={form.reason}
            onChange={form.setReason}
            error={form.errors.reason}
          />

          <DisputeDescriptionField
            value={form.description}
            onChange={form.setDescription}
            error={form.errors.description}
          />

          <EvidenceUploader token={form.token} onChange={form.setEvidenceItems} />

          <DisputeFormActions
            cancelHref="/app/freelancer/disputes"
            isSubmitting={form.isSubmitting}
            hasPendingEvidence={form.hasPendingEvidence}
            submitError={form.errors.submit}
          />
        </form>
      </div>
    </div>
  );
}

export default function FreelancerNewDisputePage(): React.JSX.Element {
  return (
    <Suspense fallback={<DisputeFormSkeleton />}>
      <FreelancerNewDisputeScreen />
    </Suspense>
  );
}
