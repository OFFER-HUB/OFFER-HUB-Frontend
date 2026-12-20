import { JOB_LIMITS } from "@/constants/job-form-copy";
import type { CreateOfferPayload, Offer, UpdateOfferPayload } from "@/lib/api/offers";
import { dayFromNow, daysUntil, endOfDayIso, toDay } from "@/lib/calendar-day";
import type { JobFormOutput, JobFormValues } from "./job-form.schema";

/** The API takes 1 to 365 days. */
const MAX_DELIVERY_DAYS = 365;

export const savedDay = (offer: Offer): string => toDay(new Date(offer.deadline));

const lines = (texts: string[]): { text: string }[] => (texts.length > 0 ? texts : [""]).map((text) => ({ text }));

/** A job from before scopes existed has no lists: it gets one empty line in each to fill in. */
export function toFormValues(offer?: Offer): JobFormValues {
  return {
    title: offer?.title ?? "",
    category: offer?.category ?? "",
    description: offer?.description ?? "",
    deliverables: lines(offer?.deliverables ?? []),
    acceptanceCriteria: lines((offer?.acceptanceCriteria ?? []).map(({ text }) => text)),
    budget: offer?.budget ?? "",
    deadline: offer ? savedDay(offer) : "",
    revisionsIncluded: offer?.revisionsIncluded ?? JOB_LIMITS.revisions.default,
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
    deliveryDays: Math.min(Math.max(daysUntil(values.deadline), 1), MAX_DELIVERY_DAYS),
  };
}

/** A deadline that didn't change is left out: the API would refuse one that is less than a day away. */
export function toUpdatePayload(values: JobFormOutput, offer: Offer): UpdateOfferPayload {
  const { deadline, deliveryDays, ...rest } = toCreatePayload(values);
  if (values.deadline !== savedDay(offer)) return { ...rest, deadline, deliveryDays };
  const needsDays = !offer.deliveryDays && values.deadline >= dayFromNow(1);
  return needsDays ? { ...rest, deliveryDays } : rest;
}
