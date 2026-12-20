/** The parts of a marketplace user that decide how their name is shown. */
interface DisplayableUser {
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

/**
 * Full name when both parts are present, otherwise the username, otherwise
 * whichever name part there is, otherwise the fallback. Public users carry no email.
 */
export function getMarketplaceUserDisplayName(
  user: DisplayableUser | null | undefined,
  fallback = "Freelancer"
): string {
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  if (user?.firstName && user.lastName) return fullName;
  return user?.username || fullName || fallback;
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
