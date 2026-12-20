import { ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import type { ReactNode } from "react";

export interface WorkspaceHeaderProps {
  title: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  badge?: ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  /** An icon button: at the end of the title row, or in the top right corner below 820px. */
  menu?: ReactNode;
}

/** Back link, title and status. The badge sits on the right, or under the title below 820px. */
export function WorkspaceHeader({
  title,
  subtitle,
  meta,
  badge,
  backHref,
  backLabel = "Back",
  actions,
  menu,
}: WorkspaceHeaderProps): React.JSX.Element {
  return (
    <div className="relative">
      {backHref && (
        <ButtonLink
          href={backHref}
          variant="tertiary"
          size="sm"
          iconLeft={<Icon path={ICON_PATHS.chevronLeft} size="sm" />}
          className="min-h-11 px-0 text-helper workspace:text-sm"
        >
          {backLabel}
        </ButtonLink>
      )}
      <div className="flex flex-col gap-2 workspace:flex-row workspace:items-start workspace:justify-between workspace:gap-6">
        <div className="min-w-0 space-y-1">
          <h1
            title={title}
            className="line-clamp-3 break-words text-xl font-bold text-text-primary workspace:line-clamp-none workspace:text-2xl"
          >
            {title}
          </h1>
          {subtitle && <div className="text-helper text-text-secondary workspace:text-body">{subtitle}</div>}
          {meta && <div className="text-helper text-text-secondary">{meta}</div>}
        </div>
        {(badge || actions || menu) && (
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
            {badge}
            {actions}
            {menu && <div className="absolute right-0 top-0 workspace:static">{menu}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
