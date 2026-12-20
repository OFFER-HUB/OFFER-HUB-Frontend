"use client";

import { useEffect, useState } from "react";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

const COPIED_MS = 2000;

/** A long id or fingerprint shown short: "sha256: 9f2c…a71e". The button copies all of it. */
export function CopyValue({ label, value }: { label: string; value: string }): React.JSX.Element {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return undefined;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
    } catch {
      // The browser refused; the title still has the whole value
    }
  }

  return (
    <span className="inline-flex items-center gap-1 text-helper text-text-secondary">
      <span title={value}>{`${label}: ${value.slice(0, 4)}…${value.slice(-4)}`}</span>
      <button
        type="button"
        aria-label={`Copy the full ${label}`}
        onClick={() => void copy()}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Icon path={ICON_PATHS.copy} size="sm" />
        <span aria-live="polite">{isCopied ? "Copied" : ""}</span>
      </button>
    </span>
  );
}
