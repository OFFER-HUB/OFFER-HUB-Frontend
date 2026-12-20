"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tab, TabList, TabPanel, Tabs } from "@/components/ui/Tabs";
import { useOrderDeliveries } from "@/hooks/useOrderDeliveries";
import { listOrderFiles } from "@/lib/orders/files";
import type { Order } from "@/types/order.types";
import { ActivityTab } from "./ActivityTab";
import { DeliveriesTab } from "./DeliveriesTab";
import { FilesTab } from "./FilesTab";
import { OverviewTab } from "./OverviewTab";
import { TabSkeleton } from "./TabSkeleton";

const TAB_PARAM = "tab";
const TABS = ["overview", "deliveries", "files", "activity"] as const;
type OrderTab = (typeof TABS)[number];

const isOrderTab = (value: string | null): value is OrderTab => TABS.some((tab) => tab === value);
const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

interface OrderTabsProps {
  order: Order;
  isSeller: boolean;
  names: { buyer: string; seller: string };
  onOrderUpdated: (order: Order) => void;
  onSubmitDelivery?: () => void;
}

/** What was agreed, what was delivered, the files and what happened. The open tab is in the URL. */
export function OrderTabs({ order, isSeller, names, onOrderUpdated, onSubmitDelivery }: OrderTabsProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const data = useOrderDeliveries(order);

  const asked = params.get(TAB_PARAM);
  const fallback: OrderTab = data.deliveries.length > 0 ? "deliveries" : "overview";
  const current = isOrderTab(asked) ? asked : fallback;
  // Without a tab in the URL, the deliveries decide which one opens
  const isDeciding = !isOrderTab(asked) && data.isLoading;

  function open(tab: string): void {
    const next = new URLSearchParams(params);
    next.set(TAB_PARAM, tab);
    router.replace(`${pathname}?${next}`, { scroll: false });
  }

  const deliveryCount = data.deliveries.length;
  const fileCount = listOrderFiles(order, data.deliveries, isSeller).length;
  const shared = { order, data, isSeller, onOrderUpdated };

  return (
    <Tabs value={current} onChange={open}>
      <div className="space-y-4">
        <TabList label="Order details">
          <Tab value="overview">Overview</Tab>
          <Tab value="deliveries" count={deliveryCount} countLabel={plural(deliveryCount, "delivery", "deliveries")}>Deliveries</Tab>
          <Tab value="files" count={fileCount} countLabel={plural(fileCount, "file", "files")}>Files</Tab>
          <Tab value="activity">Activity</Tab>
        </TabList>
        {isDeciding ? (
          <TabSkeleton label="Loading order details…" />
        ) : (
          <>
            <TabPanel value="overview"><OverviewTab order={order} /></TabPanel>
            <TabPanel value="deliveries">
              <DeliveriesTab {...shared} freelancerName={names.seller} onSubmitDelivery={onSubmitDelivery} />
            </TabPanel>
            <TabPanel value="files"><FilesTab {...shared} names={names} /></TabPanel>
            <TabPanel value="activity"><ActivityTab {...shared} /></TabPanel>
          </>
        )}
      </div>
    </Tabs>
  );
}
