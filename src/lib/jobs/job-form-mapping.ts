import type { CreateOfferPayload, Offer, UpdateOfferPayload } from "@/lib/api/offers";
import { dayFromNow, daysUntil, endOfDayIso, toDay } from "@/lib/calendar-day";
import { SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { toMilestoneRows, toMilestonesPayload } from "@/lib/scope/milestones";
import { toRows } from "@/lib/scope/scope.schema";
import type { JobFormOutput, JobFormValues } from "./job-form.schema";

const DAYS = SCOPE_LIMITS.deliveryDays;

export const savedDay = (offer: Offer): string => toDay(new Date(offer.deadline));

/** A job from before scopes existed has no lists: it gets one empty line in each to fill in. */
export function toFormValues(offer?: Offer): JobFormValues {
  return {
    title: offer?.title ?? "",
    category: offer?.category ?? "",
    description: offer?.description ?? "",
    deliverables: toRows(offer?.deliverables ?? []),
    acceptanceCriteria: toRows((offer?.acceptanceCriteria ?? []).map(({ text }) => text)),
    budget: offer?.budget ?? "",
    deadline: offer ? savedDay(offer) : "",
    revisionsIncluded: offer?.revisionsIncluded ?? SCOPE_LIMITS.revisions.default,
    payInMilestones: (offer?.milestones?.length ?? 0) > 0,
    milestones: toMilestoneRows(offer?.milestones),
  };
}

export function toCreatePayload(values: JobFormOutput): CreateOfferPayload {
  return {
    title: values.title,
    category: values.category,
    description: values.description,
    budget: Number(values.budget).toFixed(2),
    deliverables: values.deliverables.map(({ text }) => text),
    acceptanceCriteria: values.acceptanceCriteria,
    revisionsIncluded: values.revisionsIncluded,
    deadline: endOfDayIso(values.deadline),
    deliveryDays: Math.min(Math.max(daysUntil(values.deadline), DAYS.min), DAYS.max),
    milestones: toMilestonesPayload(values, values.budget),
  };
}

/** A deadline that didn't change is left out: the API would refuse one that is less than a day away. */
export function toUpdatePayload(values: JobFormOutput, offer: Offer): UpdateOfferPayload {
  const { deadline, deliveryDays, ...rest } = toCreatePayload(values);
  if (values.deadline !== savedDay(offer)) return { ...rest, deadline, deliveryDays };
  const needsDays = !offer.deliveryDays && values.deadline >= dayFromNow(1);
  return needsDays ? { ...rest, deliveryDays } : rest;
}
