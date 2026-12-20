import Link from "next/link";
import { cn } from "@/lib/cn";
import { LoadingSpinner } from "@/components/ui/Icon";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode, Ref } from "react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "danger"
  /** @deprecated use "tertiary" */
  | "ghost"
  /** @deprecated use "secondary" */
  | "outline";

type ButtonSize =
  | "sm"
  | "md"
  /** @deprecated use "md" */
  | "lg";

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

interface ButtonContentProps {
  children?: ReactNode;
  /** Shows a spinner instead of the left icon and disables the button. The label stays. */
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** @deprecated use iconLeft or iconRight */
  icon?: ReactNode;
  /** @deprecated use iconLeft or iconRight */
  iconPosition?: "left" | "right";
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonStyleOptions,
    Omit<ButtonContentProps, "children"> {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const SECONDARY =
  "bg-surface text-primary shadow-small hover:text-primary-hover active:shadow-inset disabled:hover:text-primary";
const TERTIARY =
  "text-text-secondary hover:text-text-primary hover:underline underline-offset-4";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white shadow-small hover:bg-primary-hover active:shadow-inset disabled:hover:bg-primary",
  secondary: SECONDARY,
  tertiary: TERTIARY,
  danger: "bg-danger text-white shadow-small hover:bg-danger-hover active:shadow-inset disabled:hover:bg-danger",
  ghost: TERTIARY,
  outline: SECONDARY,
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: "min-h-9 px-4 py-1.5 text-[14px]",
  md: "min-h-11 px-5 py-2 text-[15px]",
  lg: "px-8 py-4 text-lg",
};

/** The same look for elements that can't be a Button, such as a file input's label. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonStyleOptions = {}): string {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:shadow-small",
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    fullWidth && "w-full"
  );
}

function ButtonContent({
  children,
  loading = false,
  iconLeft,
  iconRight,
  icon,
  iconPosition = "right",
}: ButtonContentProps): React.JSX.Element {
  const left = loading ? <LoadingSpinner size="sm" /> : (iconLeft ?? (iconPosition === "left" && icon));
  const right = iconRight ?? (iconPosition === "right" && icon);
  return (
    <>
      {left && <span className="inline-flex shrink-0">{left}</span>}
      {children}
      {right && <span className="inline-flex shrink-0">{right}</span>}
    </>
  );
}

export function Button({
  children,
  variant,
  size,
  fullWidth,
  loading = false,
  iconLeft,
  iconRight,
  icon,
  iconPosition,
  className,
  disabled,
  ...props
}: ButtonProps): React.JSX.Element {
  return (
    <button
      aria-busy={loading || undefined}
      {...props}
      disabled={disabled || loading}
      className={cn(buttonStyles({ variant, size, fullWidth }), className)}
    >
      <ButtonContent {...{ loading, iconLeft, iconRight, icon, iconPosition }}>{children}</ButtonContent>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> &
  ButtonStyleOptions &
  Pick<ButtonContentProps, "iconLeft" | "iconRight">;

/** A link that looks like a Button. */
export function ButtonLink({
  children,
  variant,
  size,
  fullWidth,
  iconLeft,
  iconRight,
  className,
  ...props
}: ButtonLinkProps): React.JSX.Element {
  return (
    <Link {...props} className={cn(buttonStyles({ variant, size, fullWidth }), className)}>
      <ButtonContent {...{ iconLeft, iconRight }}>{children}</ButtonContent>
    </Link>
  );
}
