import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { cn } from "@/lib/cn";

/** The star that puts a proposal on the shortlist. A pressed state, not only a colour. */
export function ShortlistToggle({ isOn, onToggle, disabled }: { isOn: boolean; onToggle: () => void; disabled?: boolean }): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-helper font-semibold transition-shadow",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
        isOn ? "bg-background text-primary shadow-inset" : "bg-surface text-text-secondary shadow-small hover:text-text-primary"
      )}
    >
      <Icon path={ICON_PATHS.star} size="sm" className={cn(isOn && "fill-current")} />
      {isOn ? COPY.shortlisted : COPY.shortlist}
    </button>
  );
}
