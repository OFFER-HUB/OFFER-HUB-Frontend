"use client";

import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_FORMATS_LABEL,
  attachmentProblem,
} from "@/lib/attachment-files";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { useAuthStore } from "@/stores/auth-store";
import {
  uploadOrderAttachment,
  deleteOrderAttachment,
  addOrderProjectNote,
} from "@/lib/api/orders";
import { useOrderAttachmentUrl } from "@/hooks/useOrderAttachmentUrl";
import type {
  Order,
  OrderStatus,
  OrderAttachment,
  OrderAttachmentUrlError,
  OrderProjectNote,
} from "@/types/order.types";
import { ROLE_LABEL } from "@/constants/glossary";

interface OrderDeliverablesCardProps {
  orderId: string;
  orderStatus: OrderStatus;
  metadata?: {
    attachments?: OrderAttachment[];
    notes?: OrderProjectNote[];
    [key: string]: unknown;
  };
  isBuyer: boolean;
  isSeller: boolean;
  /** The escrow paid the seller, which unlocks final files for the client. */
  isReleased: boolean;
  onOrderUpdated: (order: Order) => void;
}

const FINAL_LOCKED_TEXT = "Unlocks when you release the payment";

/** Message for a file that could not be opened. */
function openErrorText(err: unknown): string {
  if ((err as OrderAttachmentUrlError)?.code === "FINAL_LOCKED") return `${FINAL_LOCKED_TEXT}.`;
  return err instanceof Error ? err.message : "Could not open this file. Please try again.";
}

/**
 * Image thumbnail for a private order file: asks for a short-lived URL when
 * it renders and retries once with a fresh one if the link has expired.
 */
function SignedThumbnail({
  file,
  resolveUrl,
}: {
  file: OrderAttachment;
  resolveUrl: (file: OrderAttachment, options?: { fresh?: boolean }) => Promise<string>;
}): React.JSX.Element {
  const [src, setSrc] = useState<string | null>(file.url ?? null);
  const [failed, setFailed] = useState(false);
  const retried = useRef(false);

  useEffect(() => {
    let cancelled = false;
    resolveUrl(file)
      .then((url) => !cancelled && setSrc(url))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [file, resolveUrl]);

  const handleError = () => {
    if (retried.current) {
      setFailed(true);
      return;
    }
    retried.current = true;
    resolveUrl(file, { fresh: true })
      .then(setSrc)
      .catch(() => setFailed(true));
  };

  if (failed || !src) {
    return (
      <div className="w-full h-full flex items-center justify-center text-text-secondary">
        {failed ? <Icon path={ICON_PATHS.document} size="sm" /> : <LoadingSpinner size="sm" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={file.name}
      onError={handleError}
      className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
    />
  );
}

type TabType = "files" | "notes";

export function OrderDeliverablesCard({
  orderId,
  orderStatus,
  metadata,
  isBuyer,
  isSeller,
  isReleased,
  onOrderUpdated,
}: OrderDeliverablesCardProps): React.JSX.Element {
  const { token, user } = useAuthStore();
  const { resolveUrl } = useOrderAttachmentUrl(token, orderId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isInProgress = [
    "IN_PROGRESS",
    "DELIVERED",
    "REVISION_REQUESTED",
    "COMPLETED",
    "ESCROW_FUNDED",
    "RELEASE_REQUESTED",
    "RELEASED",
    "REFUND_REQUESTED",
    "REFUNDED",
    "DISPUTED",
    "CLOSED",
  ].includes(orderStatus);

  const [activeTab, setActiveTab] = useState<TabType>("files");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileCategory, setFileCategory] = useState<string>(
    isBuyer ? "reference" : "deliverable"
  );
  const [fileNote, setFileNote] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [noteMessage, setNoteMessage] = useState("");
  const [isPostingNote, setIsPostingNote] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Lightbox Image Preview Modal state
  const [previewImage, setPreviewImage] = useState<OrderAttachment | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);

  // Close lightbox on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewImage(null);
        setPreviewUrl(null);
      }
    };
    if (previewImage) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImage]);

  const attachments = metadata?.attachments || [];

  /** Final files stay locked for everyone but the seller until the escrow releases (S-05). */
  const isLocked = (file: OrderAttachment): boolean =>
    file.category === "final" && !isSeller && !isReleased;

  const openPreview = async (file: OrderAttachment) => {
    setPreviewImage(file);
    setPreviewUrl(file.url ?? null);
    try {
      setPreviewUrl(await resolveUrl(file));
    } catch (err: unknown) {
      setPreviewImage(null);
      setStatusMessage({ type: "error", text: openErrorText(err) });
    }
  };

  const closePreview = () => {
    setPreviewImage(null);
    setPreviewUrl(null);
  };

  /**
   * Downloads a file. The signed link answers with `Content-Disposition:
   * attachment` and the original file name, so navigating to it starts the
   * download and leaves this page where it is; opening a tab would leave an
   * empty one behind.
   */
  const handleOpenFile = async (file: OrderAttachment) => {
    try {
      setOpeningId(file.id);
      const url = await resolveUrl(file, { fresh: true });
      window.location.assign(url);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: openErrorText(err) });
    } finally {
      setOpeningId(null);
    }
  };
  const notes = metadata?.notes || [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const problem = attachmentProblem(file);
      if (problem) {
        setStatusMessage({ type: "error", text: problem });
        setSelectedFile(null);
        e.target.value = "";
        return;
      }
      setSelectedFile(file);
      setStatusMessage(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !token) return;

    try {
      setIsUploading(true);
      setStatusMessage(null);

      const updated = await uploadOrderAttachment(
        token,
        orderId,
        selectedFile,
        fileCategory,
        fileNote
      );

      onOrderUpdated(updated);
      setSelectedFile(null);
      setFileNote("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setStatusMessage({
        type: "success",
        text: "File uploaded successfully to cloud storage.",
      });
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to upload file. Please try again.";
      setStatusMessage({
        type: "error",
        text: errorMsg,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!token) return;
    try {
      setDeletingId(attachmentId);
      setStatusMessage(null);

      const updated = await deleteOrderAttachment(token, orderId, attachmentId);
      onOrderUpdated(updated);
      if (previewImage?.id === attachmentId) {
        closePreview();
      }
      setStatusMessage({
        type: "success",
        text: "File removed from workspace.",
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to delete file.";
      setStatusMessage({
        type: "error",
        text: errorMsg,
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handlePostNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim() || !token) return;

    try {
      setIsPostingNote(true);
      setStatusMessage(null);

      const updated = await addOrderProjectNote(token, orderId, noteMessage.trim());
      onOrderUpdated(updated);
      setNoteMessage("");
      setStatusMessage({
        type: "success",
        text: "Project update recorded.",
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to post update.";
      setStatusMessage({
        type: "error",
        text: errorMsg,
      });
    } finally {
      setIsPostingNote(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDate = (isoStr: string): string => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <>
      <Card className="sm:p-7 space-y-6">
        {/* Header & Neumorphic Tab Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-light">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-surface text-primary flex items-center justify-center shadow-small">
                <Icon path={isInProgress ? ICON_PATHS.folder : ICON_PATHS.document} size="sm" />
              </div>
              <h2 className="text-base font-bold text-text-primary">
                {isInProgress ? "Deliverables & Evidence Hub" : "Project References & Requirements"}
              </h2>
            </div>
            <p className="text-xs text-text-secondary mt-1.5 pl-0.5 leading-relaxed">
              {isInProgress
                ? "Exchange project references, work evidence, and final deliverables securely in the cloud."
                : "Upload wireframes, design references, or technical specs so the freelancer understands your vision."}
            </p>
          </div>

          {/* Neumorphic Tab Switcher Track */}
          <div className="p-1.5 rounded-2xl bg-background shadow-inset flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("files")}
              className={cn(
                "px-4 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2",
                activeTab === "files"
                  ? "bg-surface text-primary font-bold shadow-small"
                  : "text-text-secondary hover:text-text-primary font-medium hover:bg-surface/40"
              )}
            >
              <Icon path={ICON_PATHS.document} size="sm" className="w-3.5 h-3.5" />
              <span>{isInProgress ? "Files & Deliverables" : "Files & Specs"}</span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold transition-all",
                  activeTab === "files"
                    ? "bg-primary text-white"
                    : "bg-border-light text-text-secondary"
                )}
              >
                {attachments.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={cn(
                "px-4 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2",
                activeTab === "notes"
                  ? "bg-surface text-primary font-bold shadow-small"
                  : "text-text-secondary hover:text-text-primary font-medium hover:bg-surface/40"
              )}
            >
              <Icon
                path={isInProgress ? ICON_PATHS.chat : ICON_PATHS.lock}
                size="sm"
                className="w-3.5 h-3.5"
              />
              <span>Project Updates</span>
              {!isInProgress ? (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-tone-warning-bg text-tone-warning-fg">
                  Locked
                </span>
              ) : (
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold transition-all",
                    activeTab === "notes"
                      ? "bg-primary text-white"
                      : "bg-border-light text-text-secondary"
                  )}
                >
                  {notes.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Feedback Banner (Soft Neumorphic Inset) */}
        {statusMessage && (
          <div
            className={cn(
              "p-4 rounded-2xl text-xs flex items-center justify-between",
              statusMessage.type === "success"
                ? "bg-success/10 text-success-fg shadow-inset"
                : "bg-danger/10 text-danger shadow-inset"
            )}
          >
            <div className="flex items-center gap-2.5">
              <Icon
                path={
                  statusMessage.type === "success"
                    ? ICON_PATHS.check
                    : ICON_PATHS.alertCircle
                }
                size="sm"
                className={
                  statusMessage.type === "success"
                    ? "text-success-fg"
                    : "text-danger"
                }
              />
              <span className="font-semibold">{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-text-secondary hover:text-text-primary cursor-pointer p-1"
            >
              <Icon path={ICON_PATHS.close} size="sm" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab 1: Files & Deliverables / Specifications */}
        {activeTab === "files" && (
          <div className="space-y-6">
            {/* Neumorphic Sunken Upload Panel */}
            <form
              onSubmit={handleUpload}
              className="p-5 sm:p-6 rounded-2xl bg-background shadow-inset space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-surface text-primary flex items-center justify-center shadow-small">
                    <Icon path={ICON_PATHS.upload} size="sm" className="w-3.5 h-3.5" />
                  </div>
                  <span>
                    {isInProgress
                      ? "Upload Deliverable or Evidence"
                      : "Attach References & Requirements"}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-text-secondary bg-surface px-2.5 py-1 rounded-lg shadow-small">
                  Max 10MB • Cloud Storage
                </span>
              </div>
              <p className="text-[11px] text-text-secondary -mt-1">
                Accepted: {ATTACHMENT_FORMATS_LABEL}. Put anything else, like source code, in a ZIP.
              </p>

              {/* Category Selector with Raised Neumorphic Buttons */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2">
                  Attachment Purpose
                </label>
                <div className="flex flex-wrap gap-2">
                  {(isBuyer
                    ? [
                        { id: "reference", label: "Design Reference / Wireframe" },
                        { id: "brief", label: "Requirements & Brief" },
                        { id: "evidence", label: "Assets & Brand Materials" },
                      ]
                    : [
                        { id: "final", label: "Final Package" },
                        { id: "deliverable", label: "Work in Progress" },
                        { id: "evidence", label: "Work Evidence" },
                        { id: "reference", label: "Source Files" },
                      ]
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFileCategory(cat.id)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs transition-all cursor-pointer",
                        fileCategory === cat.id
                          ? "bg-primary text-white font-bold shadow-small"
                          : "bg-surface text-text-secondary hover:text-text-primary font-medium shadow-small active:shadow-inset"
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                {fileCategory === "final" && (
                  <p className="mt-2 text-[11px] text-text-secondary flex items-center gap-1.5">
                    <Icon path={ICON_PATHS.lock} size="sm" className="w-3.5 h-3.5 text-primary" />
                    The client can download the final package once they release the payment.
                  </p>
                )}
              </div>

              {/* Sunken Neumorphic File & Note Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
                <div className="sm:col-span-6">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ATTACHMENT_ACCEPT}
                    onChange={handleFileChange}
                    className="w-full text-xs text-text-secondary file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-surface file:text-primary file:shadow-small file:cursor-pointer cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-6">
                  <input
                    type="text"
                    placeholder="Optional brief description or note..."
                    value={fileNote}
                    onChange={(e) => setFileNote(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface shadow-inset text-xs text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                  />
                </div>
              </div>

              {/* Selected File Review & Neumorphic Submit Button */}
              {selectedFile && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-light">
                  <div className="text-xs text-text-secondary flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Icon path={ICON_PATHS.document} size="sm" className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-bold text-text-primary truncate max-w-[220px]">
                      {selectedFile.name}
                    </span>
                    <span className="font-mono text-text-secondary">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    loading={isUploading}
                    iconLeft={<Icon path={ICON_PATHS.upload} size="sm" />}
                  >
                    {isUploading ? "Uploading to Cloud..." : "Upload to Cloud"}
                  </Button>
                </div>
              )}
            </form>

            {/* Attached Files Section */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Attached Project Files ({attachments.length})
                </h3>
                <span className="text-[11px] text-text-secondary">
                  Click any image to enlarge and preview
                </span>
              </div>

              {attachments.length === 0 ? (
                <div className="p-8 rounded-2xl bg-background shadow-inset text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-surface text-text-secondary/50 mx-auto flex items-center justify-center shadow-small">
                    <Icon path={ICON_PATHS.document} size="md" />
                  </div>
                  <p className="text-xs font-bold text-text-primary">
                    {isInProgress
                      ? "No deliverables or evidence attached yet"
                      : "No reference files or specs attached yet"}
                  </p>
                  <p className="text-[11px] text-text-secondary max-w-sm mx-auto leading-relaxed">
                    {isSeller
                      ? "Upload work previews, deliverable packages, or evidence to showcase progress to the client."
                      : "Upload project specifications, wireframes, mockups, or reference assets so the freelancer understands the scope."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {attachments.map((file) => {
                    const isImage = file.mimeType?.startsWith("image/");
                    const isPdf = file.mimeType?.includes("pdf");
                    const isZip =
                      file.mimeType?.includes("zip") || file.name.endsWith(".zip");
                    const locked = isLocked(file);

                    return (
                      <div
                        key={file.id}
                        className="p-5 rounded-2xl bg-surface shadow-raised transition-all flex flex-col justify-between space-y-3.5"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Visual Thumbnail for Images or Icon for Documents */}
                              {locked ? (
                                <div
                                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-background text-text-secondary shadow-inset"
                                  title={FINAL_LOCKED_TEXT}
                                >
                                  <Icon path={ICON_PATHS.lock} size="sm" />
                                </div>
                              ) : isImage ? (
                                <button
                                  type="button"
                                  onClick={() => openPreview(file)}
                                  className="relative group/thumb cursor-pointer overflow-hidden rounded-xl w-12 h-12 flex-shrink-0 bg-background shadow-small focus:outline-none"
                                  title="Click to enlarge"
                                >
                                  <SignedThumbnail file={file} resolveUrl={resolveUrl} />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                                    <Icon path={ICON_PATHS.eye} size="sm" />
                                  </div>
                                </button>
                              ) : (
                                <div
                                  className={cn(
                                    "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-xs shadow-small",
                                    isPdf
                                      ? "bg-danger"
                                      : isZip
                                        ? "bg-warning"
                                        : "bg-secondary"
                                  )}
                                >
                                  <Icon
                                    path={isZip ? ICON_PATHS.folder : ICON_PATHS.document}
                                    size="sm"
                                  />
                                </div>
                              )}

                              <div className="min-w-0">
                                <p
                                  className="text-xs font-bold text-text-primary truncate"
                                  title={file.name}
                                >
                                  {file.name}
                                </p>
                                <p className="text-[10px] text-text-secondary mt-0.5">
                                  {formatFileSize(file.size)} • {formatDate(file.createdAt)}
                                </p>
                              </div>
                            </div>

                            <span
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex-shrink-0",
                                file.category === "final"
                                  ? "bg-tone-neutral-bg text-tone-neutral-fg"
                                  : file.category === "deliverable" || file.category === "preview"
                                  ? "bg-tone-success-bg text-tone-success-fg"
                                  : file.category === "evidence"
                                    ? "bg-tone-warning-bg text-tone-warning-fg"
                                    : "bg-tone-primary-bg text-tone-primary-fg"
                              )}
                            >
                              {file.category || "File"}
                            </span>
                          </div>

                          {file.note && (
                            <p className="text-[11px] text-text-secondary bg-background rounded-xl p-3 shadow-inset leading-relaxed italic">
                              "{file.note}"
                            </p>
                          )}

                          {locked && (
                            <p className="flex items-center gap-2 rounded-xl bg-background px-3 py-2 text-[11px] font-semibold text-text-secondary shadow-inset">
                              <Icon path={ICON_PATHS.lock} size="sm" className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{FINAL_LOCKED_TEXT}</span>
                            </p>
                          )}
                        </div>

                        {/* Footer: Neumorphic Actions & Role Pill */}
                        <div className="pt-3 border-t border-border-light flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-[11px] text-text-secondary flex items-center gap-1.5">
                            <span
                              className={cn(
                                "w-2 h-2 rounded-full",
                                file.uploaderRole === "buyer"
                                  ? "bg-primary"
                                  : "bg-success"
                              )}
                            />
                            <span className="font-bold text-text-primary">
                              Uploaded by {ROLE_LABEL[file.uploaderRole]}
                            </span>
                            {file.uploaderName && (
                              <span className="text-text-secondary/70 truncate max-w-[100px]">
                                ({file.uploaderName})
                              </span>
                            )}
                          </span>

                          <div className="flex items-center gap-2">
                            {locked ? null : isImage ? (
                              <Button
                                type="button"
                                onClick={() => openPreview(file)}
                                variant="secondary"
                                size="sm"
                                iconLeft={<Icon path={ICON_PATHS.eye} size="sm" className="w-3.5 h-3.5" />}
                              >
                                Enlarge
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                onClick={() => handleOpenFile(file)}
                                variant="secondary"
                                size="sm"
                                loading={openingId === file.id}
                                iconLeft={<Icon path={ICON_PATHS.download} size="sm" className="w-3.5 h-3.5" />}
                              >
                                Download
                              </Button>
                            )}

                            {(file.uploadedBy === user?.id || isBuyer || isSeller) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachment(file.id)}
                                disabled={deletingId === file.id}
                                className="p-1.5 rounded-xl bg-background text-text-secondary hover:text-danger shadow-small active:shadow-inset transition-all cursor-pointer disabled:opacity-50"
                                title="Delete file"
                              >
                                {deletingId === file.id ? (
                                  <LoadingSpinner size="sm" className="w-3.5 h-3.5" />
                                ) : (
                                  <Icon path={ICON_PATHS.trash} size="sm" className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Project Updates & Notes */}
        {activeTab === "notes" && (
          <div className="space-y-5">
            {!isInProgress ? (
              /* Locked State when payment is not yet confirmed and order is not in progress */
              <div className="p-8 sm:p-10 rounded-2xl bg-background shadow-inset text-center space-y-3.5">
                <div className="w-14 h-14 rounded-2xl bg-surface text-warning-fg mx-auto flex items-center justify-center shadow-small">
                  <Icon path={ICON_PATHS.lock} size="md" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    Project Updates Unlock Once Payment is Confirmed
                  </h3>
                  <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed mt-1">
                    Work progress updates, deliverables delivery, and milestone notes will become active once the escrow funds are reserved and the order enters "In Progress".
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    onClick={() => setActiveTab("files")}
                    variant="secondary"
                    size="sm"
                    iconLeft={<Icon path={ICON_PATHS.document} size="sm" className="w-3.5 h-3.5" />}
                  >
                    Go to Files & Specifications
                  </Button>
                </div>
              </div>
            ) : (
              /* Active State when in progress */
              <>
                {/* Neumorphic Note Composer Box */}
                <form
                  onSubmit={handlePostNote}
                  className="p-5 sm:p-6 rounded-2xl bg-background shadow-inset space-y-3.5"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-surface text-primary flex items-center justify-center shadow-small">
                      <Icon path={ICON_PATHS.chat} size="sm" className="w-3.5 h-3.5" />
                    </div>
                    <label className="text-xs font-bold text-text-primary uppercase tracking-wider">
                      Add Project Note or Milestone Update
                    </label>
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Write a progress note, milestone update, or instruction for this order..."
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                    className="w-full p-4 rounded-xl bg-surface shadow-inset text-xs text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all resize-y"
                  />

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!noteMessage.trim()}
                      loading={isPostingNote}
                      iconLeft={<Icon path={ICON_PATHS.send} size="sm" />}
                    >
                      {isPostingNote ? "Posting..." : "Post Update"}
                    </Button>
                  </div>
                </form>

                {/* Timeline of Notes with Raised Neumorphic Cards */}
                <div className="space-y-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    Update History ({notes.length})
                  </h3>

                  {notes.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-background shadow-inset text-center space-y-2">
                      <p className="text-xs font-bold text-text-primary">
                        No project notes recorded yet
                      </p>
                      <p className="text-[11px] text-text-secondary max-w-sm mx-auto leading-relaxed">
                        Keep a public audit trail of project requirements, feedback, and milestones.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notes.map((note) => (
                        <div
                          key={note.id}
                          className="p-5 rounded-2xl bg-surface shadow-raised space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  note.authorRole === "buyer" ? "bg-primary" : "bg-success"
                                )}
                              />
                              <span className="text-xs font-bold text-text-primary">
                                {note.authorName || ROLE_LABEL[note.authorRole]}
                              </span>
                              {note.authorName && (
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-md text-[10px] font-bold",
                                    note.authorRole === "buyer"
                                      ? "bg-tone-primary-bg text-tone-primary-fg"
                                      : "bg-tone-success-bg text-tone-success-fg"
                                  )}
                                >
                                  {ROLE_LABEL[note.authorRole]}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-text-secondary">
                              {formatDate(note.createdAt)}
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl bg-background shadow-inset">
                            <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap break-words">
                              {note.message}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Card>

      {/* Lightbox Modal for Enlarging and Inspecting Image Attachments */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
          onClick={closePreview}
        >
          <div
            className="relative max-w-4xl w-full bg-surface rounded-2xl p-5 shadow-2xl space-y-4 max-h-[92vh] flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border-light">
              <div className="min-w-0 pr-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-text-primary truncate">
                    {previewImage.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary">
                    {previewImage.category || "Attachment"}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">
                  Uploaded by {previewImage.uploaderName || ROLE_LABEL[previewImage.uploaderRole]} •{" "}
                  {formatFileSize(previewImage.size)}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <Button
                  type="button"
                  onClick={() => handleOpenFile(previewImage)}
                  disabled={openingId === previewImage.id}
                  variant="secondary"
                  size="sm"
                  iconLeft={<Icon path={ICON_PATHS.download} size="sm" className="w-3.5 h-3.5" />}
                >
                  Download
                </Button>

                <button
                  type="button"
                  onClick={closePreview}
                  className="p-2 rounded-xl bg-background text-text-secondary hover:text-text-primary shadow-small active:shadow-inset transition-all cursor-pointer"
                  title="Close preview"
                >
                  <Icon path={ICON_PATHS.close} size="sm" />
                </button>
              </div>
            </div>

            {/* Enlarged Image Display */}
            <div className="flex-1 min-h-0 flex items-center justify-center bg-background rounded-xl p-2 sm:p-4 shadow-inset overflow-hidden">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={previewImage.name}
                  className="max-h-[68vh] max-w-full rounded-lg object-contain"
                />
              ) : (
                <LoadingSpinner size="md" />
              )}
            </div>

            {previewImage.note && (
              <div className="p-3 rounded-xl bg-background text-xs text-text-secondary italic shadow-inset">
                "{previewImage.note}"
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
