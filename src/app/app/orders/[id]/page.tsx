"use client";

import { useParams } from "next/navigation";
import { LegacyOrderDetail } from "@/components/orders/legacy/LegacyOrderDetail";
import { OrderWorkspace } from "@/components/orders/workspace/OrderWorkspace";
import { useOrderWorkspaceFlag } from "@/lib/flags";

export default function OrderDetailPage(): React.JSX.Element {
  const params = useParams();
  const orderId = typeof params.id === "string" ? params.id : "";
  const isWorkspaceEnabled = useOrderWorkspaceFlag();

  return isWorkspaceEnabled ? <OrderWorkspace orderId={orderId} /> : <LegacyOrderDetail orderId={orderId} />;
}
