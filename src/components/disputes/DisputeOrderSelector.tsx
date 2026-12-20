"use client";

import { cn } from "@/lib/cn";
import { NEUMORPHIC_CARD } from "@/lib/styles";
import type { Order } from "@/types/order.types";

interface DisputeOrderSelectorProps {
  orders: Order[];
  isLoading: boolean;
  selectedId: string;
  onSelect: (orderId: string) => void;
  error?: string;
  /** The freelancer sees who the order is with; the client does not need it. */
  showClientName?: boolean;
}

/** "Select Order" card of the dispute form, shared by both sides. */
export function DisputeOrderSelector({
  orders,
  isLoading,
  selectedId,
  onSelect,
  error,
  showClientName = false,
}: DisputeOrderSelectorProps): React.JSX.Element {
  return (
    <div className={NEUMORPHIC_CARD}>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Select Order</h2>
      <div className="space-y-3">
        {isLoading ? (
          <p className="text-text-secondary text-sm">Loading eligible orders...</p>
        ) : orders.length === 0 ? (
          <p className="text-text-secondary text-sm">
            No in-progress orders available for dispute.
          </p>
        ) : (
          orders.map((order) => (
            <label
              key={order.id}
              className={cn(
                "flex items-center gap-3 p-4 rounded-xl cursor-pointer",
                "transition-all duration-200",
                selectedId === order.id
                  ? "bg-primary/10 shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]"
                  : "bg-background hover:bg-background/80"
              )}
            >
              <input
                type="radio"
                name="order"
                value={order.id}
                checked={selectedId === order.id}
                onChange={(event) => onSelect(event.target.value)}
                className="w-4 h-4 text-primary accent-primary"
              />
              <div>
                <span className="text-text-primary font-medium">{order.title}</span>
                {showClientName && order.buyer?.email && (
                  <p className="text-text-secondary text-sm">
                    Client: {order.buyer.email.split("@")[0]}
                  </p>
                )}
              </div>
            </label>
          ))
        )}
      </div>
      {error && <p className="text-error text-sm mt-2">{error}</p>}
    </div>
  );
}
