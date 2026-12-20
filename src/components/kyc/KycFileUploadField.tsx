"use client";

import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/cn";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { buttonStyles } from "@/components/ui/Button";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { useAuthStore } from "@/stores/auth-store";
import {
  KYC_DOCUMENT_MAX_BYTES,
  KYC_DOCUMENT_TYPES,
  uploadKycDocument,
  type KycDocumentKind,
} from "@/lib/api/kyc";

export interface KycFileUploadFieldProps {
  label: string;
  kind: KycDocumentKind;
  /** File id of the document uploaded in this form, empty until then. */
  value: string | undefined;
  /** An earlier submission already has this document. */
  onFile?: boolean;
  onChange: (fileId: string) => void;
  error?: string;
  optional?: boolean;
}

/**
 * A single KYC document/selfie upload to private storage. The form only keeps the
 * file id: the file is never served back, so the preview is the local image, shown
 * only while it uploads.
 */
export function KycFileUploadField({
  label,
  kind,
  value,
  onFile,
  onChange,
  error,
  optional,
}: KycFileUploadFieldProps): React.JSX.Element {
  const token = useAuthStore((state) => state.token);
  const inputId = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;

    if (!KYC_DOCUMENT_TYPES.includes(file.type)) {
      setUploadError("Use a JPEG, PNG, WebP or PDF file");
      return;
    }
    if (file.size > KYC_DOCUMENT_MAX_BYTES) {
      setUploadError("The file must be 10 MB or smaller");
      return;
    }

    setUploadError(null);
    setPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    setIsUploading(true);
    try {
      onChange(await uploadKycDocument(token, file, kind));
    } catch (uploadErr) {
      setUploadError(uploadErr instanceof Error ? uploadErr.message : "Upload failed");
    } finally {
      setIsUploading(false);
      setPreview(null);
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-medium text-text-primary mb-2">
        {label} {optional && <span className="text-text-secondary font-normal">(optional)</span>}
      </label>

      <div className={cn(NEUMORPHIC_INSET, "rounded-xl p-3 flex items-center gap-3")}>
        {isUploading ? (
          <>
            {preview && (
              <img src={preview} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
            )}
            <p className="text-helper text-text-secondary">Uploading…</p>
          </>
        ) : value || onFile ? (
          <p className="text-xs text-success flex items-center gap-1 min-w-0 truncate">
            <Icon path={ICON_PATHS.check} size="sm" className="shrink-0" />
            {value ? "Uploaded" : "On file"}
          </p>
        ) : (
          <p className="text-helper text-text-secondary">No file uploaded yet</p>
        )}

        <label
          htmlFor={inputId}
          className={cn(
            buttonStyles({ variant: "secondary", size: "sm" }),
            "ml-auto shrink-0 text-text-secondary hover:text-text-primary"
          )}
        >
          {isUploading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <Icon path={ICON_PATHS.upload} size="sm" />
          )}
          {value || onFile ? "Replace" : "Upload"}
        </label>
        <input
          id={inputId}
          type="file"
          accept={KYC_DOCUMENT_TYPES.join(",")}
          className="sr-only"
          disabled={isUploading}
          onChange={handleFileChange}
          aria-invalid={Boolean(error || uploadError)}
          aria-describedby={error || uploadError ? `${inputId}-error` : undefined}
        />
      </div>

      {(error || uploadError) && (
        <p id={`${inputId}-error`} className="mt-1.5 text-helper text-danger">
          {uploadError ?? error}
        </p>
      )}
    </div>
  );
}
