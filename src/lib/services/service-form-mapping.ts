import { SERVICE_LIMITS } from "@/constants/service-form-copy";
import { toRows } from "@/lib/scope/scope.schema";
import type { CreateServicePayload, Service } from "@/types/service.types";
import { formatsToDeliverable, splitDeliverables } from "./formats";
import type { ServiceFormOutput, ServiceFormValues } from "./service-form.schema";

/** A service from before scopes existed has no lists: it gets one empty line in each to fill in. */
export function toServiceFormValues(service?: Service): ServiceFormValues {
  const { items, formats } = splitDeliverables(service?.deliverables ?? []);
  return {
    title: service?.title ?? "",
    category: service?.category ?? "",
    description: service?.description ?? "",
    deliverables: toRows(items),
    acceptanceCriteria: toRows((service?.acceptanceCriteria ?? []).map(({ text }) => text)),
    formats,
    deliveryDays: service ? String(service.deliveryDays) : "",
    revisionsIncluded: service?.revisionsIncluded ?? SERVICE_LIMITS.revisions.default,
    price: service?.price ?? "",
  };
}

/** The review days are not sent: the API works them out from the price and refuses the field. */
export function toServicePayload(values: ServiceFormOutput): CreateServicePayload {
  const items = values.deliverables.map(({ text }) => text);
  return {
    title: values.title,
    category: values.category,
    description: values.description,
    price: Number(values.price).toFixed(2),
    deliveryDays: Number(values.deliveryDays),
    deliverables: values.formats.length > 0 ? [...items, formatsToDeliverable(values.formats)] : items,
    acceptanceCriteria: values.acceptanceCriteria,
    revisionsIncluded: values.revisionsIncluded,
  };
}
