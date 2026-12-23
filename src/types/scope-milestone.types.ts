/** A milestone as a job or a service stores it: criteria by their position in the list (OFFER-HUB-API#500). */
export interface ScopeMilestone {
  ref: string;
  title: string;
  /** Decimal string with 2 decimals. */
  amount: string;
  criteriaIndexes: number[];
  /** Counted from the day the order is paid. */
  dueInDays: number;
}
