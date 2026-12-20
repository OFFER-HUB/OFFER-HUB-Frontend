export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

/** Returns an error message or null if the file is valid for portfolio images. */
export function validatePortfolioImageFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Each image must be ${MAX_FILE_SIZE / (1024 * 1024)}MB or smaller (this file is ${mb}MB)`;
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Use JPEG, PNG, WebP, or GIF — this file type is not supported";
  }
  return null;
}
