"use client";

import { useParams } from "next/navigation";
import { OrderWorkspace } from "@/components/orders/workspace/OrderWorkspace";

export default function OrderDetailPage(): React.JSX.Element {
  const params = useParams();
  const orderId = typeof params.id === "string" ? params.id : "";

  return <OrderWorkspace orderId={orderId} />;
}
