import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode, Ref } from "react";

type CardElevation = "raised" | "small" | "inset" | "flat";
type CardVariant = "neumorphic" | "neumorphic-inset" | "flat" | "outlined";

interface CardProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
  /** raised: cards and panels. small: chips. inset: wells and list containers. */
  elevation?: CardElevation;
  padding?: "none" | "sm" | "md" | "lg";
  as?: "div" | "section" | "article" | "li";
  /** Adds the hover lift and focus ring of a clickable row. Give it a tabIndex if nothing inside is focusable. */
  interactive?: boolean;
  /** @deprecated use elevation */
  variant?: CardVariant;
}

const ELEVATION_CLASS: Record<CardElevation, string> = {
  raised: "bg-surface shadow-raised",
  small: "bg-surface shadow-small",
  inset: "bg-background shadow-inset",
  flat: "bg-surface",
};

const VARIANT_CLASS: Record<CardVariant, string> = {
  neumorphic: ELEVATION_CLASS.raised,
  "neumorphic-inset": ELEVATION_CLASS.inset,
  flat: ELEVATION_CLASS.flat,
  outlined: cn(ELEVATION_CLASS.flat, "border border-border-light"),
};

const PADDING_CLASS = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
} as const;

/** Classes of an interactive card, for rows that have to be a link. */
export const CARD_INTERACTIVE = cn(
  "cursor-pointer transition-all duration-200 hover:-translate-y-px",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
);

export function Card({
  children,
  ref,
  elevation,
  variant = "neumorphic",
  padding = "md",
  as = "div",
  interactive = false,
  className,
  ...props
}: CardProps): React.JSX.Element {
  // Every allowed tag takes the same attributes, so one tag type is enough for the ref
  const Tag = as as "div";
  return (
    <Tag
      ref={ref as Ref<HTMLDivElement>}
      className={cn(
        "rounded-2xl",
        elevation ? ELEVATION_CLASS[elevation] : VARIANT_CLASS[variant],
        PADDING_CLASS[padding],
        interactive && CARD_INTERACTIVE,
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
