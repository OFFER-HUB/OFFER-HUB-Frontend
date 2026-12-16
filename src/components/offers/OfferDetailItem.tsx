"use client";

import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { ICON_CONTAINER } from "@/lib/styles";

interface DetailItemProps {
  icon: string;
  iconBgColor: string;
  label: string;
  value: string;
}

/** Icon + label/value row used by the client offer detail page. */
export function OfferDetailItem({
  icon,
  iconBgColor,
  label,
  value,
}: DetailItemProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <div className={cn(ICON_CONTAINER, iconBgColor)}>
        <Icon path={icon} size="sm" className="text-white" />
      </div>
      <div>
        <p className="text-sm text-text-secondary">{label}</p>
        <p className="font-semibold text-text-primary">{value}</p>
      </div>
    </div>
  );
}
