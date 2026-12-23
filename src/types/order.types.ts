import type { FeeBreakdown } from './fees.types';

export type OrderStatus =
  | 'ORDER_CREATED'
  | 'FUNDS_RESERVED'
  | 'ESCROW_CREATING'
  | 'ESCROW_FUNDING'
  | 'ESCROW_FUNDED'
  | 'IN_PROGRESS'
  | 'DELIVERED'
  | 'REVISION_REQUESTED'
  | 'RELEASE_REQUESTED'
  | 'RELEASED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  | 'DISPUTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  /** Legacy: only orders the API could not classify. */
  | 'CLOSED';

/** Orders that will never change again. */
export const TERMINAL_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'COMPLETED',
  'REFUNDED',
  'CANCELLED',
  'EXPIRED',
  'CLOSED',
]);

/**
 * Orders that count as finished work. `CLOSED` and `RELEASED` are kept so the
 * UI works against an API from before `COMPLETED` existed.
 */
export const COMPLETED_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'COMPLETED',
  'RELEASED',
  'CLOSED',
]);

/** The side of the order that has to act, as the API names it. */
export type OrderNextActor = 'BUYER' | 'SELLER' | 'NONE';

/** What that side has to do. */
export type OrderNextAction =
  | 'PAY'
  | 'FINISH_FUNDING'
  | 'DELIVER'
  | 'REVIEW_DELIVERY'
  | 'CLAIM_PAYMENT'
  | 'REQUEST_LATE_REFUND'
  | 'SUBMIT_REVISION'
  | 'RESPOND_DISPUTE'
  | 'AWAIT_ARBITER'
  | 'SIGN_PAYOUT'
  | 'NONE';

/** The dispute of an order, as the order itself carries it. */
export interface OrderDisputeSummary {
  id: string;
  status: string;
  openedBy: 'BUYER' | 'SELLER';
  responseDueAt?: string | null;
  evidenceClosesAt?: string | null;
  respondentFirstActivityAt?: string | null;
}

export type OrderSource = 'DIRECT' | 'SERVICE' | 'APPLICATION';

/** Either side of an order, as embedded in the order payload. */
export interface OrderParticipantWallet {
  type: string;
  publicKey: string;
}

export interface OrderParticipant {
  id: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  /** Present when the API includes the participant's primary wallet. */
  wallet?: OrderParticipantWallet;
}

/** Soroban escrow backing an order, present once the contract has been created. */
export interface OrderEscrow {
  id: string;
  status: string;
  trustlessContractId?: string;
  fundedAt?: string | null;
  /** Set when the escrow paid the seller, including dispute and milestone splits. */
  releasedAt?: string | null;
  refundedAt?: string | null;
}

/** What both sides agreed on when the order was created. It never changes. */
export interface OrderScope {
  deliverables: string[];
  /** File formats agreed, from the service; missing on older orders */
  formats?: string[];
  acceptanceCriteria: { id: string; text: string }[];
  revisionsIncluded: number;
  reviewDays: number;
  deliveryDays: number;
  createdAt: string;
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  serviceId?: string;
  source: OrderSource;
  title: string;
  description: string;
  amount: string;
  status: OrderStatus;
  /** The delivery date passed with nothing delivered. Missing on older API versions. */
  late?: boolean;
  /** The review time ended and the freelancer can claim. Missing on older API versions. */
  claimable?: boolean;
  /** When an unpaid order expires. Null once it is paid or cancelled; missing on older API versions. */
  paymentDueAt?: string | null;
  deliveryDueAt?: string | null;
  reviewEndsAt?: string | null;
  revisionDueAt?: string | null;
  /** Who acts next, what they do and until when. Missing on older API versions: see `resolveNextStep`. */
  nextActor?: OrderNextActor;
  nextAction?: OrderNextAction;
  nextActionDueAt?: string | null;
  /** On an order paid in milestones, the milestone the next action is about (OFFER-HUB-API#500). */
  nextActionMilestoneRef?: string | null;
  /** When the freelancer last delivered, for orders that did not go through a delivery with files. */
  deliveredAt?: string | null;
  /** Rounds of changes the client already asked for. */
  revisionsUsed?: number;
  /** Null on orders from before scopes were recorded. */
  scope?: OrderScope | null;
  /** The contract was created but the payment never arrived. Missing on older API versions. */
  fundingStalled?: boolean;
  dispute?: OrderDisputeSummary | null;
  createdAt: string;
  updatedAt: string;
  buyer?: OrderParticipant;
  seller?: OrderParticipant;
  service?: {
    id: string;
    title: string;
  };
  escrow?: OrderEscrow;
  milestones?: Milestone[];
  /** Fees and what the freelancer receives. Missing on older API versions. */
  feeBreakdown?: FeeBreakdown;
  metadata?: {
    attachments?: OrderAttachment[];
    notes?: OrderProjectNote[];
    [key: string]: unknown;
  };
}

export interface OrderAttachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  /**
   * Permanent public URL. Only sent by API versions before private storage
   * (S-05); newer ones send none and files are opened through
   * `getOrderAttachmentUrl`.
   */
  url?: string;
  publicId?: string;
  uploadedBy: string;
  uploaderRole: 'buyer' | 'seller';
  uploaderName?: string;
  category?: 'brief' | 'reference' | 'evidence' | 'preview' | 'deliverable' | 'final';
  note?: string | null;
  createdAt: string;
}

/** Short-lived download link for one order file. */
export interface OrderAttachmentUrl {
  url: string;
  /** ISO time after which the link stops working (about 10 minutes). */
  expiresAt: string;
}

/** An order file error the UI reacts to, e.g. `FINAL_LOCKED`. */
export type OrderAttachmentUrlError = Error & { code?: string; status?: number };

export interface OrderProjectNote {
  id: string;
  message: string;
  authorId: string;
  authorRole: 'buyer' | 'seller';
  authorName?: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  orderId: string;
  title: string;
  description: string;
  amount: string;
  /**
   * COMPLETED means the seller marked the work done — RELEASED means the
   * funds actually left escrow and paid the seller (see
   * OFFER-HUB-API#281). A milestone can be COMPLETED for a while before
   * it's RELEASED.
   */
  status: 'OPEN' | 'COMPLETED' | 'RELEASED';
  dueDate?: string;
  completedAt?: string;
  /** Orders paid in milestones (OFFER-HUB-API#500): its ref in the plan ("m1"). */
  milestoneRef?: string;
  /** Its place in the escrow: milestones are worked in this order. */
  onChainIndex?: number | null;
  /** The acceptance criteria (scope `crt_` ids) it is checked against. */
  criteriaIds?: string[];
  /** While it is current, copies of the order's deadline fields for it. */
  dueAt?: string | null;
  deliveredAt?: string | null;
  reviewEndsAt?: string | null;
  claimable?: boolean;
  late?: boolean;
  /** What it costs and what the freelancer receives from it. */
  feeBreakdown?: FeeBreakdown;
}

export type PayoutStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED'
  | 'ON_HOLD'
  /** Authorized BlindPay quote parked, waiting for a non-custodial seller to sign the transfer client-side. */
  | 'AWAITING_SIGNATURE';

/** BlindPay off-ramp for a released escrow. Mirrors the `Payout` Prisma model. */
export interface Payout {
  id: string;
  userId: string;
  orderId: string;
  bankAccountId: string;
  /** Set once BlindPay accepts the payout; null until then. */
  blindpayPayoutId: string | null;
  /** `"{country}/{rail}"`, e.g. `"MX/SPEI_BITSO"` — matches a rail in `SUPPORTED_CORRIDORS`. */
  corridor: string;
  status: PayoutStatus;
  usdcAmount: string;
  /** Set once BlindPay quotes/settles the payout; null before that. */
  fiatAmount: string | null;
  fiatCurrency: string;
  exchangeRate: string | null;
  /** Set only when `status` is `FAILED`. */
  failureReason: string | null;
  /**
   * False when trying again can never work (the amount is outside what a bank
   * payout accepts, $10 to $10,000). Missing on older API versions: treat as true.
   */
  retryable?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  buyer_id: string;
  seller_id: string;
  service_id?: string;
  amount: string;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}
