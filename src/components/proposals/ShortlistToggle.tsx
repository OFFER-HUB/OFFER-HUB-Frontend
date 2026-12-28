import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { cn } from "@/lib/cn";

interface ShortlistToggleProps {
  isOn: boolean;
  onToggle: () => void;
  disabled?: boolean;
  /** Star only, label kept for screen readers: the table row has no room for the word. */
  compact?: boolean;
}

/** The star that puts a proposal on the shortlist. A pressed state, not only a colour. */
export function ShortlistToggle({ isOn, onToggle, disabled, compact }: ShortlistToggleProps): React.JSX.Element {
  const label = isOn ? COPY.shortlisted : COPY.shortlist;
  return (
    <button
      type="button"
      title={compact ? label : undefined}
      aria-pressed={isOn}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-helper font-semibold transition-shadow",
        !compact && "px-3",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
        isOn ? "bg-background text-primary shadow-inset" : "bg-surface text-text-secondary shadow-small hover:text-text-primary"
      )}
    >
      <Icon path={ICON_PATHS.star} size="sm" className={cn(isOn && "fill-current")} />
      {compact ? <span className="sr-only">{label}</span> : label}
    </button>
  );
}
