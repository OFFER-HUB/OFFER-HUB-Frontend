"use client";

import { ServiceCard } from "@/components/marketplace/ServiceCard";
import { MilestonePlanPreview } from "@/components/scope";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { scopeSummary } from "@/lib/scope/scope-summary";
import type { ServiceFormValues } from "@/lib/services/service-form.schema";
import { useAuthStore } from "@/stores/auth-store";

/** The marketplace card of the service being written, and its scope in one line. */
export function ServiceCardPreview({ values }: { values: ServiceFormValues }): React.JSX.Element {
  const user = useAuthStore((state) => state.user);

  return (
    <div>
      <ServiceCard
        isPreview
        service={{
          id: "preview",
          userId: user?.id ?? "",
          title: values.title.trim() || SERVICE_FORM_COPY.preview.serviceTitle,
          description: values.description.trim() || SERVICE_FORM_COPY.preview.description,
          category: values.category || SERVICE_FORM_COPY.category.label,
          price: values.price.trim(),
          deliveryDays: Number(values.deliveryDays) || 0,
          status: "ACTIVE",
          totalOrders: 0,
          averageRating: null,
          createdAt: "",
          updatedAt: "",
          user: {
            id: user?.id ?? "",
            username: user?.username ?? null,
            firstName: user?.firstName ?? null,
            lastName: user?.lastName ?? null,
            avatarUrl: user?.avatarUrl ?? null,
            country: null,
          },
        }}
      />
      <p className="mt-4 text-helper text-text-secondary">{scopeSummary(values, values.price)}</p>
      <MilestonePlanPreview values={values} total={values.price} />
    </div>
  );
}
