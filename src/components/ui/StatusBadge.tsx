import { cn } from "@/lib/cn";
import { getStatusEntry, type StatusKind, type Tone } from "@/constants/status-map";

export const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-tone-neutral-bg text-tone-neutral-fg",
  warning: "bg-tone-warning-bg text-tone-warning-fg",
  info: "bg-tone-info-bg text-tone-info-fg",
  primary: "bg-tone-primary-bg text-tone-primary-fg",
  danger: "bg-tone-danger-bg text-tone-danger-fg",
  success: "bg-tone-success-bg text-tone-success-fg",
};

const SIZE_CLASS = {
  sm: "px-2 py-0.5 text-[12px]",
  md: "px-2.5 py-1 text-[13px]",
} as const;

interface StatusBadgeProps {
  kind: StatusKind;
  /** The API value. For orders, pass `toDisplayStatus(order)`. */
  status: string;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
}

/** A flat chip for raised cards. Label and tone come only from the status map. */
export function StatusBadge({
  kind,
  status,
  size = "md",
  className,
}: StatusBadgeProps): React.JSX.Element {
  const { label, tone } = getStatusEntry(kind, status);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-semibold",
        SIZE_CLASS[size],
        TONE_CLASS[tone],
        className
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
