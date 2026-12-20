"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JOB_FORM_ERROR, JOB_LIMITS } from "@/constants/job-form-copy";
import { deleteAttachment, uploadAttachment, type OfferAttachment } from "@/lib/api/offers";
import { ALLOWED_DOC_TYPES, ALLOWED_IMAGE_TYPES } from "@/lib/offer-form";

/** A file picked in the form and not uploaded yet. */
export interface NewAttachment {
  id: string;
  file: File;
  /** Object URL of an image. */
  preview: string | null;
}

export interface JobAttachments {
  saved: OfferAttachment[];
  added: NewAttachment[];
  error: string | null;
  add: (files: File[]) => void;
  remove: (id: string) => void;
  /** Uploads the new files and deletes the removed ones. Gives how many failed; those stay to try again. */
  sync: (token: string, offerId: string) => Promise<number>;
}

function problemOf(file: File): string | null {
  if (file.size > JOB_LIMITS.attachmentBytes) return JOB_FORM_ERROR.fileTooBig(file.name);
  const isAllowed = ALLOWED_IMAGE_TYPES.includes(file.type) || ALLOWED_DOC_TYPES.includes(file.type);
  return isAllowed ? null : JOB_FORM_ERROR.fileType(file.name);
}

/** The files of a job. Nothing changes on the server until `sync`, so Cancel really cancels. */
export function useJobAttachments(initial: OfferAttachment[]): JobAttachments {
  const [saved, setSaved] = useState(initial);
  const [removed, setRemoved] = useState<OfferAttachment[]>([]);
  const [added, setAdded] = useState<NewAttachment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const drop = useCallback((items: NewAttachment[]): void => {
    for (const { preview } of items) {
      if (!preview) continue;
      URL.revokeObjectURL(preview);
      previews.current.delete(preview);
    }
  }, []);

  const add = useCallback(
    (files: File[]): void => {
      const usable = files.filter((file) => problemOf(file) === null);
      const free = JOB_LIMITS.attachments - saved.length - added.length;
      const refused = files.map(problemOf).find((problem) => problem !== null) ?? null;
      setError(usable.length > free ? JOB_FORM_ERROR.tooManyFiles : refused);

      const items = usable.slice(0, Math.max(free, 0)).map((file): NewAttachment => {
        const preview = ALLOWED_IMAGE_TYPES.includes(file.type) ? URL.createObjectURL(file) : null;
        if (preview) previews.current.add(preview);
        return { id: crypto.randomUUID(), file, preview };
      });
      setAdded((current) => [...current, ...items]);
    },
    [added.length, saved.length]
  );

  const remove = useCallback(
    (id: string): void => {
      setError(null);
      const file = saved.find((item) => item.id === id);
      if (file) {
        setSaved((current) => current.filter((item) => item.id !== id));
        setRemoved((current) => [...current, file]);
        return;
      }
      drop(added.filter((item) => item.id === id));
      setAdded((current) => current.filter((item) => item.id !== id));
    },
    [added, drop, saved]
  );

  const sync = useCallback(
    async (token: string, offerId: string): Promise<number> => {
      const failedDeletes: OfferAttachment[] = [];
      for (const item of removed) {
        try {
          await deleteAttachment(token, item.id);
        } catch (cause) {
          console.error("Failed to delete a job attachment:", cause);
          failedDeletes.push(item);
        }
      }
      const uploaded: OfferAttachment[] = [];
      const failedUploads: NewAttachment[] = [];
      for (const item of added) {
        try {
          uploaded.push(await uploadAttachment(token, offerId, item.file));
        } catch (cause) {
          console.error("Failed to upload a job attachment:", cause);
          failedUploads.push(item);
        }
      }
      drop(added.filter((item) => !failedUploads.includes(item)));
      setRemoved(failedDeletes);
      setSaved((current) => [...current, ...uploaded]);
      setAdded(failedUploads);
      return failedDeletes.length + failedUploads.length;
    },
    [added, drop, removed]
  );

  return { saved, added, error, add, remove, sync };
}
