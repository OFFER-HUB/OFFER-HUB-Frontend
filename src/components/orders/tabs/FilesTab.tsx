"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import type { UseOrderDeliveriesResult } from "@/hooks/useOrderDeliveries";
import { fileErrorText, useOrderFileUrl } from "@/hooks/useOrderFileUrl";
import { deleteOrderAttachment } from "@/lib/api/orders";
import { formatFileSize, truncateMiddle } from "@/lib/attachment-files";
import { formatDate } from "@/lib/date-formatters";
import { canAddToOrder, canDeleteFile, listOrderFiles, type OrderFile, type OrderFileKind } from "@/lib/orders/files";
import { useAuthStore } from "@/stores/auth-store";
import type { Order } from "@/types/order.types";
import { AddFileForm } from "./AddFileForm";
import { TabSkeleton } from "./TabSkeleton";

const KIND: Record<OrderFileKind, { label: string; icon: string }> = {
  final: { label: "Final package", icon: ICON_PATHS.folder },
  work: { label: "Work in progress", icon: ICON_PATHS.document },
  preview: { label: "Preview", icon: ICON_PATHS.eye },
  evidence: { label: "Evidence", icon: ICON_PATHS.document },
  brief: { label: "Brief", icon: ICON_PATHS.document },
  reference: { label: "Reference", icon: ICON_PATHS.document },
};

const MAX_NAME = 36;
/** Characters at the end of a name that always show, so the version and the extension do. */
const NAME_END = 8;

interface FilesTabProps {
  order: Order;
  data: UseOrderDeliveriesResult;
  isSeller: boolean;
  names: Record<OrderFile["uploader"], string>;
  onOrderUpdated: (order: Order) => void;
}

export function FilesTab({ order, data, isSeller, names, onOrderUpdated }: FilesTabProps): React.JSX.Element {
  const token = useAuthStore((s) => s.token);
  const userId = useAuthStore((s) => s.user?.id);
  const getUrl = useOrderFileUrl(order.id);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [image, setImage] = useState<{ name: string; url: string } | null>(null);
  const [toDelete, setToDelete] = useState<OrderFile | null>(null);
  const [hasDeleteFailed, setHasDeleteFailed] = useState(false);

  if (data.isLoading) return <TabSkeleton label="Loading files…" />;
  const files = listOrderFiles(order, data.deliveries, isSeller);
  const latestDelivery = data.deliveries[0]?.id;

  async function open(file: OrderFile, asImage: boolean): Promise<void> {
    setOpeningId(file.id);
    setMessage(null);
    try {
      const url = await getUrl(file);
      if (!url) setMessage("We're still checking this file. Try again in a few seconds.");
      else if (asImage) setImage({ name: file.name, url });
      // The link answers as a download, so the page stays where it is
      else window.location.assign(url);
    } catch (error) {
      setMessage(fileErrorText(error));
    } finally {
      setOpeningId(null);
    }
  }

  async function remove(): Promise<void> {
    if (!token || !toDelete) return;
    setHasDeleteFailed(false);
    try {
      onOrderUpdated(await deleteOrderAttachment(token, order.id, toDelete.id));
      setToDelete(null);
    } catch (error) {
      console.error("Failed to delete the file:", error);
      setHasDeleteFailed(true);
    }
  }

  function actions(file: OrderFile): React.JSX.Element {
    const { source } = file;
    if (file.isLocked) {
      return (
        <p className="flex items-center gap-2 text-helper font-semibold text-text-primary">
          <Icon path={ICON_PATHS.lock} size="sm" />
          Unlocks when you release the payment
        </p>
      );
    }
    // The API has no link for a delivery's previews, and gives the client only the newest final package
    if (source.type === "delivery" && source.item.kind === "PREVIEW") return <></>;
    if (source.type === "delivery" && !isSeller && source.delivery.id !== latestDelivery) {
      return <p className="text-helper text-text-secondary">Replaced by a newer delivery</p>;
    }
    const isImage = source.type === "attachment" && source.attachment.mimeType?.startsWith("image/");
    const short = truncateMiddle(file.name, MAX_NAME);
    return (
      <>
        {isImage && (
          <Button type="button" variant="secondary" aria-label={`View ${short}`} disabled={openingId === file.id} onClick={() => void open(file, true)}>
            View
          </Button>
        )}
        <Button type="button" variant="secondary" aria-label={`Download ${short}`} loading={openingId === file.id} onClick={() => void open(file, false)}>
          Download
        </Button>
        {canDeleteFile(order, file, userId) && (
          <Button type="button" variant="tertiary" aria-label={`Delete ${short}`} onClick={() => setToDelete(file)}>
            Delete
          </Button>
        )}
      </>
    );
  }

  return (
    <Card className="space-y-6">
      {canAddToOrder(order) && <AddFileForm orderId={order.id} isSeller={isSeller} onOrderUpdated={onOrderUpdated} />}
      {data.hasError && (
        <ErrorState
          variant="inline"
          message="Couldn't load deliveries, so their files may be missing here."
          retryLabel="Retry"
          onRetry={() => void data.refetch()}
        />
      )}
      {message && <p role="alert" className="text-body text-danger">{message}</p>}
      {files.length === 0 ? (
        <p className="text-body text-text-primary">No files yet.</p>
      ) : (
        <ul aria-label="Files, newest first" className="space-y-3">
          {files.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-background p-4 shadow-inset">
              <Icon path={KIND[file.kind].icon} size="md" className="shrink-0 text-text-secondary" />
              <div className="min-w-48 flex-1 basis-48">
                <p title={file.name} className="flex text-body font-semibold text-text-primary">
                  <span className="truncate whitespace-pre">{file.name.slice(0, -NAME_END)}</span>
                  <span className="shrink-0 whitespace-pre">{file.name.slice(-NAME_END)}</span>
                </p>
                <p className="text-helper text-text-secondary">
                  {[
                    KIND[file.kind].label,
                    names[file.uploader],
                    formatDate(file.uploadedAt),
                    file.size !== null && formatFileSize(file.size),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {file.note && <p className="mt-1 break-words text-helper text-text-primary">{file.note}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">{actions(file)}</div>
            </li>
          ))}
        </ul>
      )}
      <Modal isOpen={image !== null} title={truncateMiddle(image?.name ?? "", MAX_NAME)} onClose={() => setImage(null)}>
        {/* A signed link from private storage, so next/image can't optimise it */}
        {image && <img src={image.url} alt={image.name} className="mx-auto max-h-[70dvh] rounded-xl" />}
      </Modal>
      <ConfirmationModal
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        title="Delete this file?"
        message="This can't be undone."
        confirmText="Delete"
        error={hasDeleteFailed ? "We couldn't delete this file. Try again." : null}
      />
    </Card>
  );
}
