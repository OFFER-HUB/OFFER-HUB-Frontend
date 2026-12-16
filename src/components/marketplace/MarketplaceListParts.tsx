"use client";

import { cn } from "@/lib/cn";

interface MarketplaceActiveFiltersProps {
  isLoading: boolean;
  count: number;
  /** "offer" or "service" (singular; the count decides pluralisation). */
  noun: string;
  filters: { category: string; minBudget: number; maxBudget: number };
  searchText: string;
  selectedCategoryLabel: string;
  onRemoveCategory: () => void;
  onRemoveBudget: () => void;
  onClearSearch: () => void;
  hasActiveFilters: boolean;
  onReset: () => void;
}

const CHIP =
  "inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-background shadow-[inset_1px_1px_2px_#d1d5db,inset_-1px_-1px_2px_#ffffff] text-primary";

/** "N results found" bar with removable chips, shared by both list pages. */
export function MarketplaceActiveFilters({
  isLoading,
  count,
  noun,
  filters,
  searchText,
  selectedCategoryLabel,
  onRemoveCategory,
  onRemoveBudget,
  onClearSearch,
  hasActiveFilters,
  onReset,
}: MarketplaceActiveFiltersProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4 mb-6 rounded-2xl bg-white/70 backdrop-blur-sm shadow-[3px_3px_6px_#d1d5db,-3px_-3px_6px_#ffffff]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-text-primary">
          {isLoading ? "Searching..." : `${count} ${noun}${count === 1 ? "" : "s"} found`}
        </span>

        {filters.category && (
          <span className={CHIP}>
            {selectedCategoryLabel}
            <button onClick={onRemoveCategory} className="hover:text-red-500 cursor-pointer ml-0.5" title="Remove filter">
              ×
            </button>
          </span>
        )}

        {(filters.minBudget > 0 || filters.maxBudget < 10000) && (
          <span className={CHIP}>
            ${filters.minBudget} - ${filters.maxBudget}
            <button onClick={onRemoveBudget} className="hover:text-red-500 cursor-pointer ml-0.5" title="Remove budget filter">
              ×
            </button>
          </span>
        )}

        {searchText && (
          <span className={CHIP}>
            &quot;{searchText}&quot;
            <button onClick={onClearSearch} className="hover:text-red-500 cursor-pointer ml-0.5" title="Remove search">
              ×
            </button>
          </span>
        )}
      </div>

      {hasActiveFilters && (
        <button
          onClick={onReset}
          className="text-xs font-semibold text-text-secondary hover:text-primary transition-colors cursor-pointer"
        >
          Clear all
        </button>
      )}
    </div>
  );
}

interface LoadMoreButtonProps {
  onClick: () => void;
  label: string;
  isLoading: boolean;
}

/** Neumorphic "Load More" button of both list pages. */
export function LoadMoreButton({
  onClick,
  label,
  isLoading,
}: LoadMoreButtonProps): React.JSX.Element {
  return (
    <div className="flex justify-center pt-8">
      <button
        onClick={onClick}
        disabled={isLoading}
        className={cn(
          "px-8 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 cursor-pointer",
          "bg-white text-primary",
          "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
          "hover:shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff] hover:scale-105",
          "active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.1)]",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        )}
      >
        {label}
      </button>
    </div>
  );
}
