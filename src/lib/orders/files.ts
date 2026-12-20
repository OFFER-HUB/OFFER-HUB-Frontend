import { TERMINAL_ORDER_STATUSES, type Order, type OrderAttachment, type OrderStatus } from "@/types/order.types";
import type { Delivery, DeliveryItem } from "@/types/delivery.types";

export type OrderFileKind = "final" | "work" | "preview" | "evidence" | "brief" | "reference";

export interface OrderFile {
  id: string;
  name: string;
  kind: OrderFileKind;
  uploader: "buyer" | "seller";
  uploadedAt: string;
  size: number | null;
  note: string | null;
  /** A final package the viewer gets once the payment is released. */
  isLocked: boolean;
  source: { type: "attachment"; attachment: OrderAttachment } | { type: "delivery"; delivery: Delivery; item: DeliveryItem };
}

const ATTACHMENT_KIND: Record<NonNullable<OrderAttachment["category"]>, OrderFileKind> = {
  final: "final",
  deliverable: "work",
  preview: "preview",
  evidence: "evidence",
  brief: "brief",
  reference: "reference",
};

export const isEscrowReleased = (order: Order): boolean =>
  order.escrow?.status === "RELEASED" || Boolean(order.escrow?.releasedAt);

/** Every file of the order, newest first: the ones attached to it and the ones handed in with a delivery. */
export function listOrderFiles(order: Order, deliveries: Delivery[], isSeller: boolean): OrderFile[] {
  const attached = (order.metadata?.attachments ?? []).map((attachment): OrderFile => {
    const kind = attachment.category ? ATTACHMENT_KIND[attachment.category] : "reference";
    return {
      id: attachment.id,
      name: attachment.name,
      kind: kind ?? "reference",
      uploader: attachment.uploaderRole,
      uploadedAt: attachment.createdAt,
      size: attachment.size,
      note: attachment.note ?? null,
      isLocked: kind === "final" && !isSeller && !isEscrowReleased(order),
      source: { type: "attachment", attachment },
    };
  });
  const delivered = deliveries.flatMap((delivery) =>
    delivery.items
      .filter((item) => item.kind !== "LINK")
      .map(
        (item): OrderFile => ({
          id: item.id,
          name: item.name,
          kind: item.kind === "FINAL" ? "final" : "preview",
          uploader: "seller",
          uploadedAt: delivery.submittedAt,
          size: item.size,
          note: null,
          isLocked: item.locked,
          source: { type: "delivery", delivery, item },
        })
      )
  );
  return [...attached, ...delivered].sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));
}

/** The API keeps every file once work was delivered or a dispute opened. */
const DELETABLE_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  "ORDER_CREATED",
  "FUNDS_RESERVED",
  "ESCROW_CREATING",
  "ESCROW_FUNDING",
  "ESCROW_FUNDED",
  "IN_PROGRESS",
]);

export function canDeleteFile(order: Order, file: OrderFile, userId: string | undefined): boolean {
  if (file.source.type !== "attachment" || file.source.attachment.uploadedBy !== userId) return false;
  if (!DELETABLE_STATUSES.has(order.status)) return false;
  return !((file.kind === "final" || file.kind === "work") && order.deliveredAt);
}

export const canAddToOrder = (order: Order): boolean => !TERMINAL_ORDER_STATUSES.has(order.status);
