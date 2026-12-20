"use client";

import { createContext, useContext, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
  baseId: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(): TabsContextValue {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Use Tab and TabPanel inside Tabs");
  return context;
}

interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

/** Holds which tab is open. `TabList` has the `Tab`s and each `TabPanel` shows when its value is the open one. */
export function Tabs({ value, onChange, children }: TabsProps): React.JSX.Element {
  const baseId = useId();
  return <TabsContext.Provider value={{ value, onChange, baseId }}>{children}</TabsContext.Provider>;
}

const MOVES: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/** Width in px of the faded end of the row (1.5rem, as in its classes). */
const EDGE = 24;

/** One row that scrolls sideways when the tabs don't fit. */
export function TabList({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const { value } = useTabs();
  const placedFor = useRef("");

  // Brings the open tab into view. A count that loads later makes the row wider, so it is placed again then.
  useEffect(() => {
    const list = ref.current;
    const open = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    const key = `${value}:${list?.scrollWidth}`;
    if (!list || !open || placedFor.current === key) return;
    placedFor.current = key;
    const row = list.getBoundingClientRect();
    const tab = open.getBoundingClientRect();
    if (tab.left < row.left) list.scrollLeft += tab.left - row.left;
    else if (tab.right > row.right - EDGE) list.scrollLeft += tab.right - row.right + EDGE;
  });

  function handleKeyDown(event: React.KeyboardEvent): void {
    const move = MOVES[event.key];
    const tabs = [...(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])];
    const index = tabs.indexOf(event.target as HTMLButtonElement);
    if (!move || index === -1) return;
    event.preventDefault();
    const next = tabs[move(index, tabs.length)];
    next.focus();
    next.click();
  }

  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="flex gap-1 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] [scrollbar-width:none]"
    >
      {children}
    </div>
  );
}

interface TabProps {
  value: string;
  children: string;
  count?: number;
  /** How a screen reader says the count: "2 deliveries". */
  countLabel?: string;
}

export function Tab({ value, children, count, countLabel }: TabProps): React.JSX.Element {
  const tabs = useTabs();
  const isOpen = tabs.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={`${tabs.baseId}-tab-${value}`}
      aria-selected={isOpen}
      aria-controls={isOpen ? `${tabs.baseId}-panel-${value}` : undefined}
      aria-label={count ? `${children}, ${countLabel ?? count}` : undefined}
      tabIndex={isOpen ? 0 : -1}
      onClick={() => tabs.onChange(value)}
      className={cn(
        "min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-4 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
        isOpen ? "bg-background font-semibold text-text-primary shadow-inset" : "text-text-secondary hover:text-text-primary"
      )}
    >
      {count ? `${children} (${count})` : children}
    </button>
  );
}

export function TabPanel({ value, children }: { value: string; children: React.ReactNode }): React.JSX.Element | null {
  const tabs = useTabs();
  if (tabs.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${tabs.baseId}-panel-${value}`}
      aria-labelledby={`${tabs.baseId}-tab-${value}`}
      tabIndex={0}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </div>
  );
}
