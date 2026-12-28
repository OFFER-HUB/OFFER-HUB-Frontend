"use client";

import { useId } from "react";
import { OrderActionPanel } from "@/components/orders/workspace/OrderActionPanel";
import { useCheckoutReadiness } from "@/hooks/useCheckoutReadiness";
import { useAuthStore } from "@/stores/auth-store";
import { CheckoutReadinessList } from "./CheckoutReadinessList";
import { CheckoutSummary } from "./CheckoutSummary";

type CheckoutActionPanelProps = Omit<React.ComponentProps<typeof OrderActionPanel>, "details" | "primaryBlocked" | "primaryDescribedBy">;

/**
 * The client's panel while an order waits for payment (H-06): the summary, a check of the wallet,
 * and one Pay button that runs both signatures. Pay stays off until the wallet can pay.
 */
export function CheckoutActionPanel(props: CheckoutActionPanelProps): React.JSX.Element {
  const readinessId = useId();
  const { order, counterpartName } = props;
  const readiness = useCheckoutReadiness(order.amount);
  const accountAddress = useAuthStore((s) => s.user?.wallet?.publicKey ?? null);

  return (
    <OrderActionPanel
      {...props}
      primaryBlocked={readiness.status === "checking" || readiness.status === "blocked"}
      primaryDescribedBy={readinessId}
      details={
        <>
          <CheckoutSummary order={order} counterpartName={counterpartName} />
          <CheckoutReadinessList
            id={readinessId}
            readiness={readiness}
            amount={order.amount}
            accountAddress={accountAddress}
            onRecheck={readiness.recheck}
          />
        </>
      }
    />
  );
}
