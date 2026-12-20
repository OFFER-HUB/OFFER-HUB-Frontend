import { useId, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

export type ActionBannerVariant = "your-turn" | "waiting" | "danger" | "info";

export interface ActionBannerProps {
  /** your-turn: the reader must act. waiting: someone else must. danger: something went wrong. */
  variant: ActionBannerVariant;
  title: string;
  body?: ReactNode;
  primary?: ReactNode;
  secondary?: ReactNode;
  countdown?: ReactNode;
}

const OUTLINE_CLASS: Record<ActionBannerVariant, string> = {
  "your-turn": "ring-2 ring-primary",
  waiting: "",
  danger: "ring-2 ring-danger",
  info: "",
};

/** Says who must act next. The buttons are full width under the text below 820px. */
export function ActionBanner({
  variant,
  title,
  body,
  primary,
  secondary,
  countdown,
}: ActionBannerProps): React.JSX.Element {
  const titleId = useId();

  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      elevation={variant === "waiting" ? "inset" : "raised"}
      padding="none"
      className={cn(
        "flex flex-col gap-3 p-4 workspace:flex-row workspace:items-center workspace:justify-between workspace:gap-6 workspace:p-6",
        OUTLINE_CLASS[variant]
      )}
    >
      <div className="min-w-0 space-y-1">
        <h2 id={titleId} className="text-title font-semibold text-text-primary">
          {title}
        </h2>
        {body && (
          <div className={cn("text-body", variant === "waiting" ? "text-text-secondary" : "text-text-primary")}>
            {body}
          </div>
        )}
        {countdown && <div className="text-helper text-text-secondary">{countdown}</div>}
      </div>
      {(primary || secondary) && (
        <div className="flex shrink-0 flex-col gap-3 *:w-full workspace:flex-row-reverse workspace:*:w-auto">
          {primary}
          {secondary}
        </div>
      )}
    </Card>
  );
}
