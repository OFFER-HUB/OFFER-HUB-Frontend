import { cn } from "@/lib/cn";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

export type OrderBannerTone = "error" | "success";

interface ToneConfig {
  title: string;
  iconPath: string;
  border: string;
  bubble: string;
  text: string;
  hover: string;
  role: "alert" | "status";
}

const TONE_CONFIG: Record<OrderBannerTone, ToneConfig> = {
  error: {
    title: "Error",
    iconPath: ICON_PATHS.alertCircle,
    border: "border-danger",
    bubble: "bg-danger/10",
    text: "text-danger",
    hover: "hover:bg-danger/5",
    role: "alert",
  },
  success: {
    title: "Success",
    iconPath: ICON_PATHS.check,
    border: "border-success",
    bubble: "bg-success/10",
    text: "text-success",
    hover: "hover:bg-success/5",
    role: "status",
  },
};

interface OrderStatusBannerProps {
  tone: OrderBannerTone;
  /** Nothing renders while this is null, so callers can drop it in unguarded. */
  message: string | null;
  onDismiss: () => void;
  /** Overrides the heading above the message. */
  title?: string;
}

/**
 * Dismissible notification bar for the outcome of an order action. Below 820px
 * it is only the message, so the main button of the page stays on screen.
 */
export function OrderStatusBanner({
  tone,
  message,
  onDismiss,
  title,
}: OrderStatusBannerProps): React.JSX.Element | null {
  if (!message) return null;

  const config = TONE_CONFIG[tone];

  return (
    <div
      role={config.role}
      className={cn(
        "flex items-center gap-2 rounded-xl py-1 pl-3 pr-1 workspace:items-start workspace:gap-3 workspace:p-4",
        NEUMORPHIC_INSET,
        "border-l-4",
        config.border
      )}
    >
      <div
        className={cn(
          "hidden h-8 w-8 shrink-0 items-center justify-center rounded-full workspace:flex",
          config.bubble
        )}
      >
        <Icon path={config.iconPath} size="sm" className={config.text} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("font-semibold max-workspace:sr-only workspace:mb-1", config.text)}>{title ?? config.title}</p>
        <p className="text-helper text-text-primary workspace:text-sm workspace:text-text-secondary">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={`Dismiss ${(title ?? config.title).toLowerCase()} message`}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-lg transition-all workspace:size-8",
          config.text,
          config.hover
        )}
      >
        <Icon path={ICON_PATHS.close} size="sm" />
      </button>
    </div>
  );
}
