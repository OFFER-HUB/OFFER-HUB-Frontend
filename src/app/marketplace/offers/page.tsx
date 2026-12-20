"use client";

import { useCallback } from "react";
import Link from "next/link";
import { getPublicOffers, type MarketplaceOffer } from "@/lib/api/marketplace";
import { OfferCard } from "@/components/marketplace/OfferCard";
import {
  CATEGORIES,
  type MarketplaceFiltersState,
} from "@/components/marketplace/MarketplaceFilters";
import { MarketplaceFiltersSidebar } from "@/components/marketplace/MarketplaceFiltersSidebar";
import {
  LoadMoreButton,
  MarketplaceActiveFilters,
} from "@/components/marketplace/MarketplaceListParts";
import { SearchBar } from "@/components/marketplace/SearchBar";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { Navbar } from "@/components/landing/Navbar";
import { cn } from "@/lib/cn";
import { useMarketplaceList } from "@/hooks/useMarketplaceList";

const DEFAULT_FILTERS: MarketplaceFiltersState = {
  category: "",
  minBudget: 0,
  maxBudget: 10000,
};

function OfferCardSkeleton(): React.JSX.Element {
  return (
    <div className="p-7 rounded-[28px] bg-white shadow-[6px_6px_14px_#d1d5db,-6px_-6px_14px_#ffffff] animate-pulse flex flex-col h-full">
      <div className="flex items-center gap-4 mb-5">
        <div className="w-14 h-14 rounded-2xl bg-gray-200 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-2/3" />
          <div className="h-3 bg-gray-200 rounded w-1/2" />
        </div>
      </div>
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-4" />
      <div className="h-7 bg-gray-200 rounded-xl w-28 mb-5" />
      <div className="space-y-2.5 mb-6">
        <div className="h-3.5 bg-gray-200 rounded w-full" />
        <div className="h-3.5 bg-gray-200 rounded w-4/5" />
      </div>
      <div className="mt-auto pt-5 border-t border-border-light flex items-center justify-between">
        <div className="h-7 bg-gray-200 rounded w-24" />
        <div className="h-10 bg-gray-200 rounded-xl w-32" />
      </div>
    </div>
  );
}

export default function BrowseOffersPage(): React.JSX.Element {
  const fetchPage = useCallback(
    ({
      filters,
      search,
      cursor,
      limit,
    }: {
      filters: MarketplaceFiltersState;
      search: string;
      cursor?: string;
      limit: number;
    }) =>
      getPublicOffers({
        category: filters.category || undefined,
        minBudget: filters.minBudget > 0 ? filters.minBudget : undefined,
        maxBudget: filters.maxBudget < 10000 ? filters.maxBudget : undefined,
        search: search || undefined,
        limit,
        cursor,
      }),
    []
  );

  const list = useMarketplaceList<MarketplaceOffer, MarketplaceFiltersState>({
    fetchPage,
    initialFilters: DEFAULT_FILTERS,
  });

  const selectedCategoryLabel =
    CATEGORIES.find((c) => c.value === list.filters.category)?.label || list.filters.category;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-background pb-20">
        {/* Hero Section */}
        <div className="w-full bg-gradient-to-b from-white to-background/60 border-b border-border-light/60 pt-10 pb-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1380px] mx-auto">
            {/* Top Switcher & Tag */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/10 text-secondary border border-secondary/20">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                  OFFER HUB MARKETPLACE
                </span>
              </div>

              {/* Segmented Switcher between Services and Offers */}
              <div className="inline-flex p-1.5 rounded-2xl bg-white shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff] self-start sm:self-auto">
                <Link
                  href="/marketplace/services"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary transition-all"
                >
                  <Icon path={ICON_PATHS.briefcase} size="sm" />
                  Services
                </Link>
                <Link
                  href="/marketplace/offers"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-primary text-white shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff] transition-all"
                >
                  <Icon path={ICON_PATHS.document} size="sm" />
                  Offers
                </Link>
              </div>
            </div>

            {/* Main Title */}
            <div className="max-w-3xl mb-6">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-text-primary tracking-tight mb-3">
                Explore Client Project Offers
              </h1>
              <p className="text-base text-text-secondary leading-relaxed">
                Discover high-value project opportunities and submit proposals directly to verified clients with escrow security.
              </p>
            </div>

            {/* Trust Signals Strip */}
            <div className="flex flex-wrap items-center gap-6 mb-7 text-xs text-text-secondary font-medium">
              <div className="flex items-center gap-2">
                <Icon path={ICON_PATHS.shield} size="sm" className="text-primary" />
                <span>Smart Contract Escrow</span>
              </div>
              <div className="flex items-center gap-2">
                <Icon path={ICON_PATHS.checkCircle} size="sm" className="text-primary" />
                <span>Verified Clients</span>
              </div>
              <div className="flex items-center gap-2">
                <Icon path={ICON_PATHS.currency} size="sm" className="text-primary" />
                <span>Protected Budgets</span>
              </div>
              <div className="flex items-center gap-2">
                <Icon path={ICON_PATHS.chat} size="sm" className="text-primary" />
                <span>Direct Proposal Submissions</span>
              </div>
            </div>

            {/* Search Bar */}
            <SearchBar
              value={list.searchInput}
              onChange={list.setSearchInput}
              onSubmit={list.submitSearch}
              onClear={list.clearSearch}
              placeholder="Search offers by project title, requirements, or keywords..."
              className="mb-6"
            />

            {/* Quick Category Chips */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {CATEGORIES.map((cat) => {
                const isActive = list.filters.category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => list.setFilters({ ...list.filters, category: cat.value })}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer",
                      isActive
                        ? "bg-primary text-white shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]"
                        : "bg-white text-text-secondary shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff] hover:text-text-primary hover:bg-white"
                    )}
                  >
                    <Icon path={cat.iconPath} size="sm" className={isActive ? "text-white" : "text-text-secondary/70"} />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content Section with balanced 1380px container */}
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          <MarketplaceActiveFilters
            isLoading={list.isLoading}
            count={list.items.length}
            noun="offer"
            filters={list.filters}
            searchText={list.searchText}
            selectedCategoryLabel={selectedCategoryLabel}
            onRemoveCategory={() => list.setFilters({ ...list.filters, category: "" })}
            onRemoveBudget={() => list.setFilters({ ...list.filters, minBudget: 0, maxBudget: 10000 })}
            onClearSearch={list.clearSearch}
            hasActiveFilters={list.hasActiveFilters}
            onReset={list.resetAllFilters}
          />

          <div className="flex flex-col lg:flex-row gap-7 items-start">
            {/* Filters Sidebar */}
            <MarketplaceFiltersSidebar
              filters={list.filters}
              onChange={list.setFilters}
              priceLabel="Budget"
              hasActiveFilters={list.hasActiveFilters}
            />

            {/* Offers Grid */}
            <div className="flex-1 min-w-0 space-y-6">
              {list.isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <OfferCardSkeleton key={i} />
                  ))}
                </div>
              ) : list.error ? (
                <EmptyState icon={ICON_PATHS.alertCircle} message={list.error} />
              ) : list.items.length === 0 ? (
                <EmptyState
                  icon={ICON_PATHS.document}
                  title="No offers found"
                  message="Try adjusting your filters or search terms to find available projects"
                  variant="card"
                  actionLabel="Reset filters"
                  onAction={list.resetAllFilters}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {list.items.map((offer) => (
                      <OfferCard
                        key={offer.id}
                        offer={offer}
                        highlightQuery={list.searchText}
                      />
                    ))}
                  </div>

                  {list.hasMore && (
                    <LoadMoreButton onClick={list.loadMore} label="Load More Offers" isLoading={list.isLoadingMore} />
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
