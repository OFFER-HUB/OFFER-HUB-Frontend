"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

const SUCCESS_MESSAGE_MS = 5000;

interface DisputeCreatedBannerProps {
  className?: string;
}

/**
 * "Your dispute has been submitted" banner, shown after the create form
 * redirects back with `?created=true`.
 */
export function DisputeCreatedBanner({
  className,
}: DisputeCreatedBannerProps): React.JSX.Element | null {
  const searchParams = useSearchParams();
  const created = searchParams.get("created") === "true";

  const [dismissed, setDismissed] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!created) return;

    const timeout = window.setTimeout(() => setExpired(true), SUCCESS_MESSAGE_MS);
    return () => window.clearTimeout(timeout);
  }, [created]);

  if (!created || dismissed || expired) return null;

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-4 rounded-xl",
        "bg-success/10 border border-success/20",
        className
      )}
    >
      <Icon path={ICON_PATHS.check} size="md" className="text-success" />
      <p className="text-success font-medium">
        Your dispute has been submitted successfully. We will review it shortly.
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="ml-auto text-success hover:text-success/80 cursor-pointer"
      >
        <Icon path={ICON_PATHS.close} size="sm" />
      </button>
    </div>
  );
}
