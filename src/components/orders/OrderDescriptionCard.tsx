"use client";

import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

const EMPTY_DESCRIPTION_LABEL = "No project brief was provided for this order.";

interface OrderDescriptionCardProps {
  description: string | null | undefined;
}

export function OrderDescriptionCard({
  description,
}: OrderDescriptionCardProps): React.JSX.Element {
  return (
    <Card className="sm:p-7">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
        <Icon path={ICON_PATHS.document} size="sm" className="text-primary" />
        <h2 className="text-base font-bold text-text-primary">
          Project Brief & Instructions
        </h2>
      </div>

      <div className="p-4 rounded-2xl bg-surface shadow-inset">
        <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap break-words font-normal">
          {description?.trim() || EMPTY_DESCRIPTION_LABEL}
        </p>
      </div>

      <p className="text-[11px] text-text-secondary mt-3 flex items-center gap-1.5">
        <Icon path={ICON_PATHS.infoCircle} size="sm" className="w-3.5 h-3.5 text-primary flex-shrink-0" />
        <span>Use the order workspace chat to send additional files or clarifications.</span>
      </p>
    </Card>
  );
}
