import type { OfferFormData, FormErrors } from "@/types/client-offer.types";
import { MIN_ORDER_AMOUNT, MIN_ORDER_AMOUNT_LABEL, MIN_ORDER_AMOUNT_REASON } from "@/lib/fees";

export const CATEGORIES = [
  { value: "", label: "Select a category" },
  { value: "web-development", label: "Web Development" },
  { value: "mobile-development", label: "Mobile Development" },
  { value: "design", label: "Design & Creative" },
  { value: "writing", label: "Writing & Translation" },
  { value: "marketing", label: "Marketing & Sales" },
  { value: "video", label: "Video & Animation" },
  { value: "music", label: "Music & Audio" },
  { value: "data", label: "Data & Analytics" },
  { value: "other", label: "Other" },
];

export const CATEGORY_LABEL_TO_VALUE: Record<string, string> = Object.fromEntries(
  CATEGORIES.filter((cat) => cat.value !== "").map((cat) => [cat.label, cat.value])
);

export const INITIAL_FORM_DATA: OfferFormData = {
  title: "",
  description: "",
  budget: "",
  category: "",
  deadline: "",
};

export const MIN_TITLE_LENGTH = 10;
export const MIN_DESCRIPTION_LENGTH = 50;
/** Smallest budget: the freelancer must still net $10 after fees (see lib/fees). */
export const MIN_BUDGET = MIN_ORDER_AMOUNT;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS = 5;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const ALLOWED_DOC_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

export function validateOfferForm(formData: OfferFormData, originalDeadline?: string): FormErrors {
  const errors: FormErrors = {};

  if (!formData.title.trim()) {
    errors.title = "Title is required";
  } else if (formData.title.length < MIN_TITLE_LENGTH) {
    errors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters`;
  }

  if (!formData.description.trim()) {
    errors.description = "Description is required";
  } else if (formData.description.length < MIN_DESCRIPTION_LENGTH) {
    errors.description = `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`;
  }

  if (!formData.budget.trim()) {
    errors.budget = "Budget is required";
  } else {
    const budgetNum = parseFloat(formData.budget);
    if (isNaN(budgetNum) || budgetNum < MIN_BUDGET) {
      errors.budget = `Budget must be at least ${MIN_ORDER_AMOUNT_LABEL}, ${MIN_ORDER_AMOUNT_REASON}`;
    }
  }

  if (!formData.category) {
    errors.category = "Please select a category";
  }

  if (!formData.deadline) {
    errors.deadline = "Deadline is required";
  } else {
    const deadlineDate = new Date(formData.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isUnchanged = originalDeadline !== undefined && formData.deadline === originalDeadline;
    if (!isUnchanged && deadlineDate < today) {
      errors.deadline = "Deadline must be in the future";
    }
  }

  return errors;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function resolveCategoryValue(categoryLabel: string): string {
  return CATEGORY_LABEL_TO_VALUE[categoryLabel] ?? "";
}
