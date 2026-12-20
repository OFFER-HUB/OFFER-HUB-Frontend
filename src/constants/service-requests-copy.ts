export const MIN_REQUIREMENTS = 20;
export const MAX_REQUIREMENTS = 2000;

/** Asking for a service. */
export const REQUEST_COPY = {
  cta: "Request this service",
  manage: "Manage service",
  terms: (title: string, price: string, days: number) => `${title} · ${price} · ${days} day${days === 1 ? "" : "s"}`,
  need: "What do you need?",
  needPlaceholder: "Describe your project, links, and anything the freelancer needs to start.",
  needHelper: `At least ${MIN_REQUIREMENTS} characters.`,
  date: "Preferred delivery date (optional)",
  dateHelper: (date: string) => `Earliest possible: ${date}.`,
  noCharge: (name: string) => `You won't be charged now. ${name} has 48 hours to accept.`,
  cancel: "Cancel",
  send: "Send request",
  sending: "Sending…",
  sentTitle: "Request sent",
  sentBody: (name: string) => `${name} has 48h to accept. You won't be charged until they accept.`,
  view: "View request",
  keepBrowsing: "Keep browsing",
} as const;

export const REQUEST_ERROR = {
  tooShort: `Describe what you need (at least ${MIN_REQUIREMENTS} characters).`,
  ownService: "You can't request your own service.",
  alreadyOpen: "You already have a pending request for this service.",
  unavailable: "This service isn't available right now.",
  generic: "We couldn't send your request. Try again.",
} as const;

/** Answering a request. */
export const ANSWER_COPY = {
  tab: "Requests",
  newTitle: "Waiting for your answer",
  pastTitle: "Past requests",
  emptyTitle: "No requests yet",
  emptyBody: "When clients request one of your services, you'll see it here. You have 48 hours to answer each one.",
  loadError: "We couldn't load your requests.",
  homeTitle: "Needs your action",
  wantedBy: (date: string) => `Client would like it by ${date}`,
  timeLeft: (left: string) => `${left} left to answer`,
  paused: "Service paused",
  accept: "Accept",
  decline: "Decline",
  goToOrder: "Go to order",
  acceptTitle: "Accept this request?",
  acceptBody: (client: string) =>
    `An order will be created and ${client} will have 72 hours to lock the payment. You start once it's secured.`,
  delivery: "Delivery date",
  deliverBy: (date: string) => `Deliver by ${date}`,
  proposeDate: "Propose another date",
  priceChanged: (now: string, then: string) =>
    `Your price changed after this request. The order will use ${now}; the client saw ${then}.`,
  confirmAccept: "Accept request",
  accepting: "Accepting…",
  declineTitle: "Decline this request?",
  reason: "Reason",
  message: "Message (optional)",
  messageHelper: "Shown to the client.",
  confirmDecline: "Decline request",
  declining: "Declining…",
  cancel: "Cancel",
} as const;

export const DECLINE_REASONS = [
  "I'm fully booked",
  "It's outside what this service includes",
  "I need more information first",
  "Other",
] as const;

/** The API keeps one text of 500 characters for the reason and the message together. */
export const MAX_DECLINE_MESSAGE = 440;

export const ANSWER_ERROR = {
  expired: "This request expired before you answered it.",
  cancelled: "The client cancelled this request.",
  answered: "This request was already answered.",
  unavailable: "This service is paused. Make it active to accept the request.",
  priceChanged: "The price changed. Check it and accept again.",
  generic: "We couldn't save your answer. Try again.",
} as const;

/** The client's page of one request. */
export const STATUS_PAGE_COPY = {
  back: "All orders",
  waiting: (name: string) => `Waiting for ${name}`,
  waitingBody: (left: string) => `They have ${left} to answer. You won't be charged until they accept.`,
  accepted: (name: string) => `${name} accepted`,
  acceptedBody: "Lock the payment within 72 hours to start.",
  acceptedDate: (date: string) => `They will deliver by ${date}.`,
  declined: (name: string) => `${name} declined`,
  expired: (name: string) => `${name} didn't answer in time`,
  cancelled: "You cancelled this request",
  notCharged: "You weren't charged.",
  yourRequest: "What you asked for",
  wantedBy: (date: string) => `You would like it by ${date}`,
  goToOrder: "Go to order",
  findSimilar: "Find similar services",
  requestAgain: "Request again",
  cancel: "Cancel request",
  cancelTitle: "Cancel this request?",
  cancelBody: (name: string) => `${name} won't be able to accept it anymore. You can send a new one later.`,
  keep: "Keep request",
  cancelError: "We couldn't cancel your request. Try again.",
  alreadyAnswered: "This request was answered while you were here.",
  notFound: "We couldn't find this request.",
  loadError: "We couldn't load this request.",
} as const;
