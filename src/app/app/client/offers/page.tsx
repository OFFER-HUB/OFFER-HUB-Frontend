"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useModeStore } from "@/stores/mode-store";
import { useAuthStore } from "@/stores/auth-store";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { NEUMORPHIC_CARD, PRIMARY_BUTTON } from "@/lib/styles";
import { cn } from "@/lib/cn";
import { getMyOffers, deleteOffer } from "@/lib/api/offers";
import type { ClientOffer, FilterStatus } from "@/types/client-offer.types";
import {
  mapApiOfferToClientOffer,
  FILTER_STATUSES,
  formatFilterLabel,
  countByStatus,
} from "@/lib/client-offer";
import { OfferRow } from "@/components/offers/OfferRow";

export default function ManageOffersPage(): React.JSX.Element {
  const { setMode } = useModeStore();
  const token = useAuthStore((state) => state.token);
  const [offers, setOffers] = useState<ClientOffer[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  const fetchOffers = useCallback(async (): Promise<void> => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const data = await getMyOffers(token);
      setOffers(data.map(mapApiOfferToClientOffer));
    } catch (error) {
      console.error("Failed to fetch offers:", error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchOffers();
  }, [fetchOffers]);

  function handleDelete(id: string): void {
    setDeleteTarget(id);
    setDeleteModalOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget || !token) return;
    setIsConfirming(true);

    try {
      await deleteOffer(token, deleteTarget);
      setOffers((prev) => prev.filter((o) => o.id !== deleteTarget));
    } catch (error) {
      console.error("Failed to delete offer:", error);
    } finally {
      setIsConfirming(false);
      setDeleteTarget(null);
      setDeleteModalOpen(false);
    }
  }

  const filteredOffers = filter === "all" ? offers : offers.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Manage Offers</h1>
          <p className="text-text-secondary mt-1">View and manage your posted job offers</p>
        </div>
        <Link href="/app/client/offers/new" className={PRIMARY_BUTTON}>
          <Icon path={ICON_PATHS.plus} size="sm" />
          Create Offer
        </Link>
      </div>

      <div className={NEUMORPHIC_CARD}>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-pulse" />
            <span className="ml-3 text-text-secondary">Loading offers...</span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {FILTER_STATUSES.map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer",
                    filter === status
                      ? "bg-primary text-white shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]"
                      : "text-text-secondary hover:text-text-primary hover:bg-background"
                  )}
                >
                  {formatFilterLabel(status)} ({countByStatus(offers, status)})
                </button>
              ))}
            </div>

            {filteredOffers.length === 0 ? (
              <EmptyState
                icon={ICON_PATHS.briefcase}
                message="No offers found"
                linkHref="/app/client/offers/new"
                linkText="Create your first offer"
              />
            ) : (
              <div className="space-y-3">
                {filteredOffers.map((offer) => (
                  <OfferRow key={offer.id} offer={offer} onDelete={handleDelete} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Offer?"
        message={`Are you sure you want to delete "${offers.find((o) => o.id === deleteTarget)?.title ?? "this offer"}"? All applicants will be notified.`}
        confirmText="Delete Offer"
        cancelText="Keep Offer"
        variant="danger"
        icon={ICON_PATHS.trash}
        isLoading={isConfirming}
      />
    </div>
  );
}
