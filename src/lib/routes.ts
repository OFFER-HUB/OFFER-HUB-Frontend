/**
 * Where each hiring action lands (H-07). One place for these paths, so a
 * page never sends someone to a generic list when the exact page exists.
 */
export const ORDERS_ROUTE = "/app/orders";
export const PROPOSALS_ROUTE = "/app/freelancer/applications";

/** The query param My proposals reads to scroll to and highlight a proposal. */
export const HIGHLIGHT_PARAM = "highlight";

export const orderRoute = (id: string): string => `${ORDERS_ROUTE}/${encodeURIComponent(id)}`;

export const requestRoute = (id: string): string => `/app/requests/${encodeURIComponent(id)}`;

export const proposalsRoute = (highlightId?: string): string =>
  highlightId ? `${PROPOSALS_ROUTE}?${HIGHLIGHT_PARAM}=${encodeURIComponent(highlightId)}` : PROPOSALS_ROUTE;

export const jobRoute = (id: string): string => `/app/client/offers/${encodeURIComponent(id)}`;
