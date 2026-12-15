/** The parts of a marketplace user that decide how their name is shown. */
interface DisplayableUser {
  email: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

type MarketplaceServiceUser = DisplayableUser;

/**
 * Full name when both parts are present, otherwise the username, otherwise the
 * local part of the email address.
 */
export function getMarketplaceUserDisplayName(user: MarketplaceServiceUser): string {
  return user.firstName && user.lastName
    ? `${user.firstName} ${user.lastName}`
    : (user.username ?? user.email.split("@")[0]);
}

/** Upper-cased first letters of the first two space-separated words. */
export function getInitials(displayName: string): string {
  return displayName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Numeric average rating, or null when the service has no rating yet. */
export function parseAverageRating(averageRating: string | null): number | null {
  return averageRating ? parseFloat(averageRating) : null;
}

/** Short month/day in the viewer's locale (e.g. "Mar 5"), or null when there is no deadline. */
export function formatOfferDeadline(deadline: string | null | undefined): string | null {
  return deadline
    ? new Date(deadline).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : null;
}

/** Backend category key -> human-readable label. The one map both detail pages import. */
export const MARKETPLACE_CATEGORY_LABELS: Record<string, string> = {
  WEB_DEVELOPMENT: "Web Development",
  MOBILE_DEVELOPMENT: "Mobile Development",
  DESIGN: "Design & Creative",
  WRITING: "Writing & Translation",
  MARKETING: "Marketing & Sales",
  VIDEO: "Video & Animation",
  MUSIC: "Music & Audio",
  DATA: "Data & Analytics",
  OTHER: "Other Services",
};

export function getMarketplaceCategoryLabel(category: string): string {
  return MARKETPLACE_CATEGORY_LABELS[category] ?? category;
}

/** `"2500.00"` -> `2500`. */
export function parseBudget(value: string): number {
  return parseFloat(value);
}

/** `2500` -> `"2,500"` (keeps up to 2 decimals only when present). */
export function formatBudget(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/** `"2026-02-15T..."` -> `"Feb 15, 2026"`. */
export function formatDeadlineLong(deadline: string): string {
  return new Date(deadline).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** `"2025-01-13T..."` -> `"Jan 2025"`, or null when there is no date. */
export function formatMemberSince(iso: string | null | undefined): string | null {
  return iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : null;
}
