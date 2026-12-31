"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "./Icon";

export interface ToastAction {
  label: string;
  href: string;
}

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  /** A link shown next to the message, such as "View proposal". */
  action?: ToastAction;
  duration?: number;
  onClose: () => void;
}

const TOAST_STYLES = {
  success: "bg-success/10 border-success/20 text-success",
  error: "bg-error/10 border-error/20 text-error",
  info: "bg-primary/10 border-primary/20 text-primary",
};

const TOAST_ICONS = {
  success: ICON_PATHS.check,
  error: ICON_PATHS.close,
  info: ICON_PATHS.chat,
};

/** A toast with a link stays longer, so there is time to reach it with the keyboard. */
const DEFAULT_DURATION_MS = 3000;
const ACTION_DURATION_MS = 8000;

export function Toast({
  message,
  type = "success",
  action,
  duration = action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS,
  onClose,
}: ToastProps): React.JSX.Element {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn(
        "fixed bottom-6 right-6 z-50",
        "px-4 py-3 rounded-xl border shadow-raised",
        "flex items-center gap-3",
        "transition-all duration-300",
        TOAST_STYLES[type],
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      )}
    >
      <Icon path={TOAST_ICONS[type]} size="md" />
      <span className="text-sm font-medium">{message}</span>
      {action && (
        <Link href={action.href} className="text-sm font-bold underline underline-offset-2 hover:no-underline">
          {action.label}
        </Link>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          setIsVisible(false);
          setTimeout(onClose, 300);
        }}
        className="ml-2 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <Icon path={ICON_PATHS.close} size="sm" />
      </button>
    </div>
  );
}
