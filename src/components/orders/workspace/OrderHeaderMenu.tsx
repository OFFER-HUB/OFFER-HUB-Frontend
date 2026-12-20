"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

interface OrderHeaderMenuProps {
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function OrderHeaderMenu({ onRefresh, isRefreshing }: OrderHeaderMenuProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    itemRef.current?.focus();
    const closeFromOutside = (event: PointerEvent): void => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeFromOutside);
    return () => document.removeEventListener("pointerdown", closeFromOutside);
  }, [isOpen]);

  function close(): void {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent): void {
    if (event.key === "Escape" && isOpen) close();
    if (event.key === "Tab") setIsOpen(false);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      itemRef.current?.focus();
    }
  }

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Order options"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex size-11 cursor-pointer items-center justify-center rounded-xl bg-surface text-text-secondary shadow-small hover:text-text-primary active:shadow-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Icon path={ICON_PATHS.dots} size="md" />
      </button>
      {isOpen && (
        <div role="menu" aria-label="Order options" className="absolute right-0 top-full z-20 mt-2 w-44 rounded-xl bg-surface p-1 shadow-raised">
          <button
            ref={itemRef}
            type="button"
            role="menuitem"
            aria-disabled={isRefreshing}
            onClick={() => {
              if (isRefreshing) return;
              onRefresh();
              close();
            }}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-body text-text-primary hover:bg-background focus-visible:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-disabled:cursor-not-allowed aria-disabled:text-text-secondary"
          >
            <Icon path={ICON_PATHS.refresh} size="sm" />
            {isRefreshing ? "Refreshing…" : "Refresh now"}
          </button>
        </div>
      )}
    </div>
  );
}
