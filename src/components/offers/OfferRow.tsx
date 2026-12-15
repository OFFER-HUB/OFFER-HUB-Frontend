"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ClientOffer } from "@/types/client-offer.types";

interface OfferRowProps {
  offer: ClientOffer;
  onDelete: (id: string) => void;
}

/** Single offer row used by the client "Manage Offers" list page. */
export function OfferRow({
  offer,
  onDelete,
}: OfferRowProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl",
        NEUMORPHIC_INSET
      )}
    >
      <div className="flex-1 min-w-0">
        <Link
          href={`/app/client/offers/${offer.id}`}
          className="font-medium text-text-primary hover:text-primary transition-colors"
        >
          {offer.title}
        </Link>
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-sm text-text-secondary">{offer.category}</span>
          <span className="text-text-secondary">•</span>
          <span className="text-sm text-text-secondary">${offer.budget.toLocaleString()}</span>
          <span className="text-text-secondary">•</span>
          <span className="text-sm text-text-secondary">{offer.applicants} applicants</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <StatusBadge status={offer.status} />

        <div className="flex items-center gap-2">
          <Link
            href={`/app/client/offers/${offer.id}`}
            className={cn(
              "p-2 rounded-xl bg-white text-primary",
              "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
              "hover:shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]",
              "active:shadow-[inset_3px_3px_6px_rgba(0,0,0,0.1)]",
              "transition-all duration-200"
            )}
            title="View"
          >
            <Icon path={ICON_PATHS.eye} size="sm" />
          </Link>
          <Link
            href={`/app/client/offers/${offer.id}/edit`}
            className={cn(
              "p-2 rounded-xl bg-white text-primary",
              "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
              "hover:shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]",
              "active:shadow-[inset_3px_3px_6px_rgba(0,0,0,0.1)]",
              "transition-all duration-200"
            )}
            title="Edit"
          >
            <Icon path={ICON_PATHS.edit} size="sm" />
          </Link>
          <button
            onClick={() => onDelete(offer.id)}
            className={cn(
              "p-2 rounded-xl bg-white text-error",
              "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
              "hover:shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]",
              "active:shadow-[inset_3px_3px_6px_rgba(0,0,0,0.1)]",
              "transition-all duration-200"
            )}
            title="Delete"
          >
            <Icon path={ICON_PATHS.trash} size="sm" />
          </button>
        </div>
      </div>
    </div>
  );
}
