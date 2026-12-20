"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { uploadOrderAttachment } from "@/lib/api/orders";
import { ATTACHMENT_ACCEPT, ATTACHMENT_FORMATS_LABEL, attachmentProblem } from "@/lib/attachment-files";
import { useAuthStore } from "@/stores/auth-store";
import type { Order, OrderAttachment } from "@/types/order.types";

type Category = NonNullable<OrderAttachment["category"]>;

const CLIENT_KINDS: [Category, string][] = [
  ["reference", "Reference"],
  ["brief", "Brief"],
  ["evidence", "Evidence"],
];
const FREELANCER_KINDS: [Category, string][] = [
  ["deliverable", "Work in progress"],
  ["final", "Final package"],
  ["reference", "Reference"],
  ["evidence", "Evidence"],
];

interface AddFileFormProps {
  orderId: string;
  isSeller: boolean;
  onOrderUpdated: (order: Order) => void;
}

export function AddFileForm({ orderId, isSeller, onOrderUpdated }: AddFileFormProps): React.JSX.Element {
  const token = useAuthStore((s) => s.token);
  const inputRef = useRef<HTMLInputElement>(null);
  const kinds = isSeller ? FREELANCER_KINDS : CLIENT_KINDS;
  const [kind, setKind] = useState<Category>(kinds[0][0]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | undefined): Promise<void> {
    if (!file || !token) return;
    const problem = attachmentProblem(file);
    setError(problem);
    if (problem) return;
    setIsUploading(true);
    try {
      onOrderUpdated(await uploadOrderAttachment(token, orderId, file, kind));
    } catch (cause) {
      console.error("Failed to upload the file:", cause);
      setError("We couldn't add this file. Try again.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 space-y-1 sm:flex-none">
          <span className="block text-helper text-text-secondary">Type of file</span>
          <select
            value={kind}
            disabled={isUploading}
            onChange={(event) => setKind(event.target.value as Category)}
            className="min-h-11 w-full rounded-xl bg-background px-4 text-body text-text-primary shadow-inset outline-none focus:ring-2 focus:ring-primary"
          >
            {kinds.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="secondary"
          loading={isUploading}
          iconLeft={<Icon path={ICON_PATHS.upload} size="sm" />}
          onClick={() => inputRef.current?.click()}
        >
          Add file
        </Button>
        <input
          ref={inputRef}
          type="file"
          aria-label="File to add"
          accept={ATTACHMENT_ACCEPT}
          className="hidden"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {kind === "final" && (
        <p className="text-helper text-text-primary">The client can download the final package once they release the payment.</p>
      )}
      <p className="text-helper text-text-secondary">{`Up to 10 MB. ${ATTACHMENT_FORMATS_LABEL}.`}</p>
      {error && <p role="alert" className="text-helper text-danger">{error}</p>}
    </div>
  );
}
