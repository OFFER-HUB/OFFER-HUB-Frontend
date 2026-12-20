"use client";

import { useState, type ReactNode } from "react";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { SCOPE_COPY } from "@/constants/scope-form-copy";

interface ScopeFormLayoutProps {
  onSubmit: (event: React.BaseSyntheticEvent) => Promise<void>;
  copy: { submit: string; submitting: string; incomplete: string };
  previewCopy: { title: string; open: string };
  preview: ReactNode;
  /** Goes above everything else in the form column. */
  banner?: ReactNode;
  apiError: string | null;
  onDismissApiError: () => void;
  isIncomplete: boolean;
  isSubmitting: boolean;
  /** Nothing can be saved, so there are no buttons. */
  isLocked?: boolean;
  cancelHref: string;
  children: ReactNode;
}

/** The frame of the job and the service form: sections and submit bar on the left, live preview on the right. */
export function ScopeFormLayout({
  onSubmit,
  copy,
  previewCopy,
  preview,
  banner,
  apiError,
  onDismissApiError,
  isIncomplete,
  isSubmitting,
  isLocked = false,
  cancelHref,
  children,
}: ScopeFormLayoutProps): React.JSX.Element {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-6"
      >
        <div className="min-w-0 space-y-3 lg:col-span-8 lg:space-y-6">
          {banner}
          <OrderStatusBanner tone="error" message={apiError} onDismiss={onDismissApiError} />
          <Button
            type="button"
            variant="secondary"
            fullWidth
            className="lg:hidden"
            iconLeft={<Icon path={ICON_PATHS.eye} size="sm" />}
            onClick={() => setIsPreviewOpen(true)}
          >
            {previewCopy.open}
          </Button>

          {children}

          {!isLocked && (
            <Card padding="none" className="sticky bottom-3 z-10 p-4">
              {isIncomplete && <p id="form-incomplete" className="mb-3 text-helper text-text-secondary">{copy.incomplete}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                <ButtonLink href={cancelHref} variant="tertiary">{SCOPE_COPY.cancel}</ButtonLink>
                {/* Not `disabled`, so a click on an incomplete form can show what is missing */}
                <Button
                  type="submit"
                  loading={isSubmitting}
                  aria-disabled={isIncomplete || undefined}
                  aria-describedby={isIncomplete ? "form-incomplete" : undefined}
                  title={isIncomplete ? copy.incomplete : undefined}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                >
                  {isSubmitting ? copy.submitting : copy.submit}
                </Button>
              </div>
            </Card>
          )}
        </div>

        <aside aria-label={previewCopy.title} className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-(--app-sticky-top) pt-4">
            <h2 className="mb-3 text-title font-semibold text-text-primary">{previewCopy.title}</h2>
            {preview}
          </div>
        </aside>
      </form>
      <Modal isOpen={isPreviewOpen} title={previewCopy.title} onClose={() => setIsPreviewOpen(false)}>
        {preview}
      </Modal>
    </>
  );
}
