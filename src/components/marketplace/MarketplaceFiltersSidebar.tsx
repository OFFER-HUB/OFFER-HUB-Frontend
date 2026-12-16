"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import {
  MarketplaceFilters,
  type MarketplaceFiltersState,
} from "@/components/marketplace/MarketplaceFilters";

interface MarketplaceFiltersSidebarProps {
  filters: MarketplaceFiltersState;
  onChange: (filters: MarketplaceFiltersState) => void;
  /** "Budget" on the offers page, "Price" on the services page. */
  priceLabel: string;
  hasActiveFilters: boolean;
}

/** Mobile filter toggle + sticky desktop sidebar, shared by both list pages. */
export function MarketplaceFiltersSidebar({
  filters,
  onChange,
  priceLabel,
  hasActiveFilters,
}: MarketplaceFiltersSidebarProps): React.JSX.Element {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <>
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className={cn(
            "w-full flex items-center justify-between p-3.5 rounded-2xl bg-white font-semibold text-sm text-text-primary cursor-pointer",
            "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]"
          )}
        >
          <div className="flex items-center gap-2">
            <Icon path={ICON_PATHS.filter} size="sm" className="text-primary" />
            <span>Filters & {priceLabel}</span>
            {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-primary" />}
          </div>
          <Icon
            path={ICON_PATHS.chevronDown}
            size="sm"
            className={cn("transition-transform duration-200", isMobileOpen && "rotate-180")}
          />
        </button>
      </div>

      <div
        className={cn(
          "w-full lg:w-64 xl:w-72 flex-shrink-0",
          isMobileOpen ? "block" : "hidden lg:block"
        )}
      >
        <div className="lg:sticky lg:top-24">
          <MarketplaceFilters filters={filters} onChange={onChange} priceLabel={priceLabel} />
        </div>
      </div>
    </>
  );
}
