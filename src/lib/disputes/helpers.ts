const DISPUTE_ELIGIBLE_STATUSES = ["ACTIVE", "FILLED", "COMPLETED"];

export function isOfferEligibleForDispute(_offerId: string, offerStatus: string): boolean {
  return DISPUTE_ELIGIBLE_STATUSES.includes(offerStatus);
}
