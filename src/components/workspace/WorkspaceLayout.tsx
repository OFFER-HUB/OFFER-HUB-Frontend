import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export interface WorkspaceLayoutProps {
  header: ReactNode;
  actionBanner?: ReactNode;
  progress?: ReactNode;
  main: ReactNode;
  aside?: ReactNode;
  /** Read-only money and deadline summary shown under the banner below 820px. */
  asideSummary?: ReactNode;
  /** Messages use a full-height variant without page scroll. */
  variant?: "page" | "fullHeight";
  /** Accessible name of the main column. */
  mainLabel?: string;
}

/**
 * The page template for orders and messages: who must act on top, progress,
 * content on the left, and money, deadline and person on the right. Below
 * 820px it is one column in the same order as the DOM.
 *
 * Goes directly inside the app shell's <main>, which gives the side padding.
 * See docs/style-guide.md.
 */
export function WorkspaceLayout({
  header,
  actionBanner,
  progress,
  main,
  aside,
  asideSummary,
  variant = "page",
  mainLabel = "Order details",
}: WorkspaceLayoutProps): React.JSX.Element {
  const fullHeight = variant === "fullHeight";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1340px] flex-col gap-3 workspace:gap-6",
        fullHeight ? "page-full-height" : "pb-6"
      )}
    >
      <header>{header}</header>
      {actionBanner}
      {asideSummary && <div className="workspace:hidden">{asideSummary}</div>}
      {progress}
      <div
        className={cn(
          "grid grid-cols-1 gap-3 workspace:grid-cols-12 workspace:gap-6",
          fullHeight && "min-h-0 flex-1 overflow-y-auto workspace:overflow-hidden"
        )}
      >
        <div
          role="region"
          aria-label={mainLabel}
          className={cn(
            "min-w-0",
            aside ? "workspace:col-span-8" : "workspace:col-span-12",
            fullHeight && "workspace:min-h-0 workspace:overflow-y-auto"
          )}
        >
          {main}
        </div>
        {aside && (
          <aside
            aria-label="Summary"
            className={cn(
              "min-w-0 workspace:col-span-4",
              // The scroll box is 16px bigger on each side so it doesn't cut the card shadows
              fullHeight
                ? "workspace:min-h-0 workspace:overflow-y-auto"
                : "workspace:sticky workspace:top-(--app-sticky-top) workspace:-m-4 workspace:max-h-[calc(100dvh-var(--app-header-height))] workspace:self-start workspace:overflow-y-auto workspace:p-4"
            )}
          >
            {aside}
          </aside>
        )}
      </div>
    </div>
  );
}
