import { SERVICE_LIMITS } from "@/constants/service-form-copy";
import { toMilestoneRows, toMilestonesPayload } from "@/lib/scope/milestones";
import { toRows } from "@/lib/scope/scope.schema";
import type { CreateServicePayload, Service } from "@/types/service.types";
import { formatsOf } from "./formats";
import type { ServiceFormOutput, ServiceFormValues } from "./service-form.schema";

/** A service from before scopes existed has no lists: it gets one empty line in each to fill in. */
export function toServiceFormValues(service?: Service): ServiceFormValues {
  const { items, formats } = formatsOf(service ?? {});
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
    payInMilestones: (service?.milestones?.length ?? 0) > 0,
    milestones: toMilestoneRows(service?.milestones),
  };
}

/** The review days are not sent: the API works them out from the price and refuses the field. */
export function toServicePayload(values: ServiceFormOutput): CreateServicePayload {
  return {
    title: values.title,
    category: values.category,
    description: values.description,
    price: Number(values.price).toFixed(2),
    deliveryDays: Number(values.deliveryDays),
    deliverables: values.deliverables.map(({ text }) => text),
    formats: values.formats,
    acceptanceCriteria: values.acceptanceCriteria,
    revisionsIncluded: values.revisionsIncluded,
    milestones: toMilestonesPayload(values, values.price),
  };
}
