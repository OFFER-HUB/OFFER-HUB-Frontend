import type { ServiceFormData, ServiceFormErrors } from "@/types/service.types";
import { MIN_ORDER_AMOUNT, MIN_ORDER_AMOUNT_LABEL, MIN_ORDER_AMOUNT_REASON } from "@/lib/fees";

export const MIN_TITLE_LENGTH = 10;
export const MIN_DESCRIPTION_LENGTH = 50;
export const MAX_DESCRIPTION_LENGTH = 2000;
/** Smallest price: the freelancer must still net $10 after fees (see lib/fees). */
export const MIN_PRICE = MIN_ORDER_AMOUNT;
export const MIN_DELIVERY_DAYS = 1;
export const MAX_DELIVERY_DAYS = 90;

export function validateServiceForm(data: ServiceFormData): ServiceFormErrors {
  const errors: ServiceFormErrors = {};

  if (!data.title.trim()) {
    errors.title = "Title is required";
  } else if (data.title.trim().length < MIN_TITLE_LENGTH) {
    errors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters`;
  }

  if (!data.description.trim()) {
    errors.description = "Description is required";
  } else if (data.description.trim().length < MIN_DESCRIPTION_LENGTH) {
    errors.description = `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`;
  } else if (data.description.trim().length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description must be less than ${MAX_DESCRIPTION_LENGTH} characters`;
  }

  if (!data.category) {
    errors.category = "Please select a category";
  }

  if (!data.price || data.price < MIN_PRICE) {
    errors.price = `Price must be at least ${MIN_ORDER_AMOUNT_LABEL}, ${MIN_ORDER_AMOUNT_REASON}`;
  }

  if (!data.deliveryDays || data.deliveryDays < MIN_DELIVERY_DAYS) {
    errors.deliveryDays = `Delivery time must be at least ${MIN_DELIVERY_DAYS} day`;
  } else if (data.deliveryDays > MAX_DELIVERY_DAYS) {
    errors.deliveryDays = `Delivery time cannot exceed ${MAX_DELIVERY_DAYS} days`;
  }

  return errors;
}
