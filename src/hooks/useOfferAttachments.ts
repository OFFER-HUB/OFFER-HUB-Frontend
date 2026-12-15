"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Attachment } from "@/types/client-offer.types";
import type { OfferAttachment } from "@/lib/api/offers";
import {
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_DOC_TYPES,
} from "@/data/client-offer.data";
import { deleteAttachment, uploadAttachment } from "@/lib/api/offers";

interface UseOfferAttachmentsOptions {
  /** Offer id when editing (uploads target this offer; delete enabled). */
  offerId?: string;
  token?: string | null;
  /** Existing backend attachments (edit mode), kept in sync by the caller. */
  existingAttachments: OfferAttachment[];
  /** Called after an existing attachment is successfully deleted server-side. */
  onExistingAttachmentDeleted?: (attachmentId: string) => void;
}

interface UseOfferAttachmentsResult {
  attachments: Attachment[];
  existingAttachments: OfferAttachment[];
  isUploading: boolean;
  isDeletingAttachmentId: string | null;
  attachmentError: string | null;
  /** Set an attachment-related error message (e.g. validation). */
  setAttachmentError: (message: string | null) => void;
  totalAttachments: number;
  canAddMoreFiles: boolean;
  hasImage: boolean;
  /** New-mode file picker: accepts a File[] and appends validated attachments. */
  handleUpload: (files: File[]) => void;
  /** Edit-mode file input change handler. */
  handleFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  removeAttachment: (id: string) => void;
  deleteExistingAttachment: (attachmentId: string) => Promise<void>;
  /** Uploads all pending new attachments; returns per-file error messages. */
  uploadNewAttachments: () => Promise<string[]>;
  /** File input ref (edit mode) to clear after selection. */
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  /** Revokes object URLs for pending attachments (cleanup on unmount). */
  reset: () => void;
}

/**
 * Attachment upload/delete lifecycle shared by the "create offer" and "edit
 * offer" flows. Encapsulates object-URL management, file validation and the
 * attachment count limits so neither page repeats them.
 */
export function useOfferAttachments({
  offerId,
  token,
  existingAttachments: existingAttachmentsProp,
  onExistingAttachmentDeleted,
}: UseOfferAttachmentsOptions): UseOfferAttachmentsResult {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [deletedExistingIds, setDeletedExistingIds] = useState<string[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeletingAttachmentId, setIsDeletingAttachmentId] = useState<
    string | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // The caller owns the source of truth for already-stored attachments (e.g.
  // after fetching an offer in edit mode); local state only tracks the ones
  // deleted in this session so the list updates without a refetch.
  const existingAttachments = useMemo(
    () => existingAttachmentsProp.filter((a) => !deletedExistingIds.includes(a.id)),
    [existingAttachmentsProp, deletedExistingIds]
  );

  const totalAttachments = useMemo(
    () => existingAttachments.length + attachments.length,
    [existingAttachments, attachments]
  );
  const canAddMoreFiles = totalAttachments < MAX_ATTACHMENTS;
  const hasImage = useMemo(
    () =>
      existingAttachments.some((a) => a.mimeType.startsWith("image/")) ||
      attachments.some((a) => a.type === "image"),
    [existingAttachments, attachments]
  );

  // Revoke pending previews only on unmount: re-running on every list change
  // would revoke URLs of attachments that are still displayed.
  const attachmentsRef = useRef(attachments);
  attachmentsRef.current = attachments;

  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((attachment) => {
        if (attachment.preview) {
          URL.revokeObjectURL(attachment.preview);
        }
      });
    };
  }, []);

  const handleUpload = useCallback(
    (files: File[]): void => {
      setAttachmentError(null);
      if (totalAttachments + files.length > MAX_ATTACHMENTS) {
        setAttachmentError(`Maximum ${MAX_ATTACHMENTS} attachments allowed`);
        return;
      }

      const newAttachments: Attachment[] = [];
      for (const file of files) {
        const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
        newAttachments.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          type: isImage ? "image" : "document",
          preview: isImage ? URL.createObjectURL(file) : undefined,
        });
      }

      setAttachments((prev) => [...prev, ...newAttachments]);
    },
    [totalAttachments]
  );

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      const files = event.target.files;
      if (!files || files.length === 0) return;

      setAttachmentError(null);

      if (totalAttachments + files.length > MAX_ATTACHMENTS) {
        setAttachmentError(`Maximum ${MAX_ATTACHMENTS} attachments allowed`);
        return;
      }

      const newAttachments: Attachment[] = [];
      let invalid = false;

      for (const file of Array.from(files)) {
        if (file.size > MAX_FILE_SIZE) {
          setAttachmentError(`File "${file.name}" exceeds 10MB limit`);
          invalid = true;
          continue;
        }

        const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
        const isDoc = ALLOWED_DOC_TYPES.includes(file.type);

        if (!isImage && !isDoc) {
          setAttachmentError(`File "${file.name}" is not a supported format`);
          invalid = true;
          continue;
        }

        newAttachments.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          type: isImage ? "image" : "document",
          preview: isImage ? URL.createObjectURL(file) : undefined,
        });
      }

      if (!invalid) {
        setAttachments((prev) => [...prev, ...newAttachments]);
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [totalAttachments]
  );

  const removeAttachment = useCallback((id: string): void => {
    setAttachments((prev) => {
      const attachment = prev.find((a) => a.id === id);
      if (attachment?.preview) {
        URL.revokeObjectURL(attachment.preview);
      }
      return prev.filter((a) => a.id !== id);
    });
    setAttachmentError(null);
  }, []);

  const deleteExistingAttachment = useCallback(
    async (attachmentId: string): Promise<void> => {
      if (!token) return;
      setIsDeletingAttachmentId(attachmentId);
      setAttachmentError(null);
      try {
        await deleteAttachment(token, attachmentId);
        setDeletedExistingIds((prev) => [...prev, attachmentId]);
        onExistingAttachmentDeleted?.(attachmentId);
      } catch (err) {
        setAttachmentError(
          `Failed to delete attachment: ${
            err instanceof Error ? err.message : "Unknown error"
          }`
        );
      } finally {
        setIsDeletingAttachmentId(null);
      }
    },
    [token, onExistingAttachmentDeleted]
  );

  const uploadNewAttachments = useCallback(async (): Promise<string[]> => {
    if (!token || attachments.length === 0) return [];

    setIsUploading(true);
    const uploadErrors: string[] = [];
    try {
      for (const attachment of attachments) {
        try {
          await uploadAttachment(token, offerId!, attachment.file);
        } catch (err) {
          uploadErrors.push(
            `Failed to upload "${attachment.file.name}": ${
              err instanceof Error ? err.message : "Unknown error"
            }`
          );
        }
      }
    } finally {
      setIsUploading(false);
    }
    return uploadErrors;
  }, [token, offerId, attachments]);

  const reset = useCallback((): void => {
    setAttachments([]);
    setAttachmentError(null);
  }, []);

  return {
    attachments,
    existingAttachments,
    isUploading,
    isDeletingAttachmentId,
    attachmentError,
    setAttachmentError,
    totalAttachments,
    canAddMoreFiles,
    hasImage,
    handleUpload,
    handleFileSelect,
    removeAttachment,
    deleteExistingAttachment,
    uploadNewAttachments,
    fileInputRef,
    reset,
  };
}
