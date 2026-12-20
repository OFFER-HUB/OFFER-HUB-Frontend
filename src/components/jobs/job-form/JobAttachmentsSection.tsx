"use client";

import { useRef, useState } from "react";
import { FieldError, FormSection } from "@/components/scope";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { BACKEND_URL } from "@/config/api";
import { JOB_FORM_COPY, JOB_LIMITS } from "@/constants/job-form-copy";
import type { JobAttachments } from "@/hooks/useJobAttachments";
import { formatFileSize, truncateMiddle } from "@/lib/attachment-files";
import { cn } from "@/lib/cn";
import { ALLOWED_DOC_TYPES, ALLOWED_IMAGE_TYPES } from "@/lib/offer-form";

const ACCEPT = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES].join(",");

interface FileRow {
  id: string;
  name: string;
  size: number;
  image: string | null;
}

function toRows({ saved, added }: JobAttachments): FileRow[] {
  return [
    ...saved.map(({ id, filename, size, mimeType, url }) => ({
      id,
      name: filename,
      size,
      image: mimeType.startsWith("image/") ? (url.startsWith("http") ? url : `${BACKEND_URL}${url}`) : null,
    })),
    ...added.map(({ id, file, preview }) => ({ id, name: file.name, size: file.size, image: preview })),
  ];
}

export function JobAttachmentsSection({
  attachments,
  disabled,
}: {
  attachments: JobAttachments;
  disabled: boolean;
}): React.JSX.Element {
  const copy = JOB_FORM_COPY.attachments;
  const input = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const rows = toRows(attachments);
  const isClosed = disabled || rows.length >= JOB_LIMITS.attachments;

  function handleDrop(event: React.DragEvent): void {
    event.preventDefault();
    setIsDragging(false);
    if (!isClosed) attachments.add(Array.from(event.dataTransfer.files));
  }

  return (
    <FormSection number={4} title={JOB_FORM_COPY.sections.attachments} disabled={disabled}>
      <button
        type="button"
        disabled={isClosed}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex w-full cursor-pointer flex-col items-center gap-1 rounded-2xl bg-background p-6 text-center shadow-inset",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60",
          isDragging && "ring-2 ring-primary"
        )}
      >
        <Icon path={ICON_PATHS.upload} size="md" className="text-primary" />
        <span className="text-body font-semibold text-text-primary">{copy.add}</span>
        <span className="text-helper text-text-secondary">{copy.hint}</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        aria-label={copy.add}
        className="hidden"
        onChange={(event) => {
          attachments.add(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      {attachments.error && <FieldError>{attachments.error}</FieldError>}
      {rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map(({ id, name, size, image }) => (
            <li key={id} className="flex items-center gap-3 rounded-xl bg-surface py-1 pl-3 pr-1 shadow-small">
              {image ? (
                <img src={image} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-text-secondary shadow-inset">
                  <Icon path={ICON_PATHS.document} size="sm" />
                </span>
              )}
              <span title={name} className="min-w-0 flex-1 truncate text-body text-text-primary">{truncateMiddle(name, 40)}</span>
              <span className="shrink-0 text-helper text-text-secondary">{formatFileSize(size)}</span>
              <button
                type="button"
                aria-label={copy.remove(name)}
                onClick={() => attachments.remove(id)}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary enabled:hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon path={ICON_PATHS.close} size="sm" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </FormSection>
  );
}
