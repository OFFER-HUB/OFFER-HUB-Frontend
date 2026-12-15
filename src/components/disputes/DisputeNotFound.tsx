import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { NEUMORPHIC_CARD, PRIMARY_BUTTON } from "@/lib/styles";

interface DisputeNotFoundProps {
  /** Dispute list to return to. */
  backHref: string;
  /** Fill the screen height (the freelancer layout scrolls inside the shell). */
  fullHeight?: boolean;
}

/** Shown when the dispute id in the URL resolves to nothing. */
export function DisputeNotFound({
  backHref,
  fullHeight = false,
}: DisputeNotFoundProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex items-center justify-center",
        fullHeight ? "page-full-height" : "py-12"
      )}
    >
      <div className={cn(NEUMORPHIC_CARD, "text-center max-w-md")}>
        <div
          className={cn(
            "w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center",
            "bg-background",
            "shadow-[inset_4px_4px_8px_#d1d5db,inset_-4px_-4px_8px_#ffffff]"
          )}
        >
          <Icon path={ICON_PATHS.flag} size="xl" className="text-text-secondary" />
        </div>
        <h2 className="text-xl font-bold text-text-primary mb-2">Dispute not found</h2>
        <p className="text-text-secondary mb-4">
          The dispute you are looking for does not exist or has been removed.
        </p>
        <Link href={backHref} className={cn(PRIMARY_BUTTON, "inline-flex text-sm")}>
          Back to Disputes
        </Link>
      </div>
    </div>
  );
}
