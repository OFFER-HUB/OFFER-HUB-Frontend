import { render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderMilestonesCard } from "@/components/orders/OrderMilestonesCard";
import { DeliveriesTab } from "@/components/orders/tabs/DeliveriesTab";
import { OrderActionBanner } from "@/components/orders/workspace/OrderActionBanner";
import { OrderActionPanel } from "@/components/orders/workspace/OrderActionPanel";
import type { ActionCode } from "@/constants/order-panels";
import { useMilestoneHandOver } from "@/hooks/useMilestoneHandOver";
import type { UseOrderDeliveriesResult } from "@/hooks/useOrderDeliveries";
import { formatDate } from "@/lib/date-formatters";
import { currentMilestone, orderMilestones } from "@/lib/orders/milestones";
import type { Delivery } from "@/types/delivery.types";
import type { Milestone, Order } from "@/types/order.types";

vi.mock("@/components/orders/tabs/DeliverySummaryCard", () => ({
  DeliverySummaryCard: ({ delivery }: { delivery: Delivery }) => <p>Delivery #{delivery.number}</p>,
}));

const NOW = new Date("2026-12-10T10:00:00Z");
const fee = (gross: string, net: string) => ({ gross, netReceived: net }) as Milestone["feeBreakdown"];

const WIREFRAMES: Milestone = {
  id: "mil_1",
  orderId: "ord_1",
  milestoneRef: "m1",
  onChainIndex: 0,
  title: "Wireframes",
  description: "",
  amount: "300.00",
  status: "RELEASED",
  dueAt: "2026-12-03T10:00:00Z",
  criteriaIds: ["crt_a"],
  feeBreakdown: fee("300.00", "282.00"),
};
const DESIGNS: Milestone = {
  id: "mil_2",
  orderId: "ord_1",
  milestoneRef: "m2",
  onChainIndex: 1,
  title: "Final designs",
  description: "",
  amount: "900.00",
  status: "OPEN",
  dueAt: "2026-12-17T10:00:00Z",
  criteriaIds: ["crt_b", "crt_c"],
  feeBreakdown: fee("900.00", "846.00"),
};

/** Sent out of escrow order on purpose: the page sorts them. */
const ORDER = {
  id: "ord_1",
  status: "IN_PROGRESS",
  source: "SERVICE",
  amount: "1200.00",
  deliveryDueAt: DESIGNS.dueAt,
  nextActor: "SELLER",
  nextAction: "DELIVER",
  nextActionMilestoneRef: "m2",
  milestones: [DESIGNS, WIREFRAMES],
  scope: {
    deliverables: [],
    acceptanceCriteria: [
      { id: "crt_a", text: "Wireframes for 5 screens" },
      { id: "crt_b", text: "Final designs in Figma" },
      { id: "crt_c", text: "Handoff notes" },
    ],
    revisionsIncluded: 2,
    reviewDays: 7,
    deliveryDays: 21,
    createdAt: "2026-11-26T10:00:00Z",
  },
} as unknown as Order;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe("order milestones", () => {
  it("puts them in escrow order and finds the current one", () => {
    expect(orderMilestones(ORDER).map((m) => m.title)).toEqual(["Wireframes", "Final designs"]);
    expect(currentMilestone(ORDER)).toMatchObject({ position: 2, count: 2, milestone: { id: "mil_2" } });
    expect(currentMilestone({ ...ORDER, nextActionMilestoneRef: null })?.milestone.id).toBe("mil_2");
  });

  it("an order paid in one release has no milestone list", () => {
    const single = { ...ORDER, milestones: [{ ...DESIGNS, amount: "1200.00" }] };
    expect(orderMilestones(single)).toEqual([]);
    const { container } = render(<OrderMilestonesCard order={single} isSeller={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists each milestone with amount, net, status, due date and criteria, the current one marked", () => {
    render(<OrderMilestonesCard order={ORDER} isSeller />);
    expect(screen.getByText("1 of 2 paid")).toBeInTheDocument();
    const [first, second] = screen.getAllByRole("listitem").filter((item) => item.tagName === "LI" && item.querySelector("dl"));
    expect(first).toHaveTextContent("Milestone 1 of 2");
    expect(first).toHaveTextContent("Wireframes");
    expect(first).toHaveTextContent("Paid");
    expect(first).toHaveTextContent("You receive$282.00 USDC");
    expect(first).toHaveTextContent(`Was due${formatDate(WIREFRAMES.dueAt ?? "")}`);
    expect(first).not.toHaveAttribute("aria-current");
    expect(second).toHaveAttribute("aria-current", "step");
    expect(second).toHaveTextContent("In progress");
    expect(second).toHaveTextContent("Amount$900.00 USDC");
    expect(second).toHaveTextContent(`Due${formatDate(DESIGNS.dueAt ?? "")}`);
    expect(within(second).getByText("Final designs in Figma")).toBeInTheDocument();
    expect(within(second).getByText("Handoff notes")).toBeInTheDocument();
  });

  it("the client sees what the freelancer receives", () => {
    render(<OrderMilestonesCard order={ORDER} isSeller={false} />);
    expect(screen.getAllByText("Freelancer receives")).toHaveLength(2);
  });
});

describe("the banner and the action panel name the current milestone", () => {
  it("in the banner", () => {
    const { container } = render(
      <OrderActionBanner order={ORDER} viewer="seller" counterpartName="Mateo" handlers={{}} isProcessing={false} />
    );
    expect(container).toHaveTextContent("Now: Milestone 2 of 2: Final designs");
  });

  it("the claim pays the current milestone only", () => {
    const claimable = {
      ...ORDER,
      status: "DELIVERED",
      claimable: true,
      revisionsUsed: 0,
      nextAction: "CLAIM_PAYMENT",
      milestones: [WIREFRAMES, { ...DESIGNS, claimable: true }],
    } as Order;
    const all: ActionCode[] = ["CLAIM_PAYMENT", "OPEN_DISPUTE", "MESSAGE"];
    render(
      <OrderActionPanel
        order={claimable}
        viewer="freelancer"
        counterpartName="Laura"
        onAction={() => {}}
        available={new Set(all)}
        isProcessing={false}
        onRefresh={() => {}}
      />
    );
    const panel = screen.getByRole("region");
    expect(panel).toHaveTextContent("Now: Milestone 2 of 2: Final designs");
    expect(panel).toHaveTextContent("Claiming pays Final designs: $846.00 USDC. The next milestone starts after it.");
  });

  it("a late refund returns every milestone not paid yet, one signature each", () => {
    const late = {
      ...ORDER,
      late: true,
      deliveryDueAt: "2026-12-01T10:00:00Z",
      nextActor: "BUYER",
      nextAction: "REQUEST_LATE_REFUND",
      nextActionMilestoneRef: "m1",
      milestones: [{ ...WIREFRAMES, status: "OPEN", late: true }, DESIGNS],
    } as Order;
    const { container } = render(
      <OrderActionBanner order={late} viewer="buyer" counterpartName="Laura" handlers={{}} isProcessing={false} />
    );
    expect(container).toHaveTextContent("Now: Milestone 1 of 2: Wireframes");
    expect(container).toHaveTextContent(
      "A late refund returns the 2 milestones not paid yet ($1,200.00 USDC), one signature each: sign, then sign again until every one is refunded."
    );
  });

  it("an order paid in one release says nothing about milestones", () => {
    const single = { ...ORDER, milestones: undefined, nextActionMilestoneRef: undefined } as unknown as Order;
    const { container } = render(
      <OrderActionBanner order={single} viewer="seller" counterpartName="Mateo" handlers={{}} isProcessing={false} />
    );
    expect(container).not.toHaveTextContent("Milestone");
  });
});

describe("deliveries by milestone", () => {
  const delivery = (id: string, number: number, milestoneId: string | null): Delivery =>
    ({ id, number, milestoneId, status: "APPROVED", note: "", submittedAt: "", decidedAt: null, items: [], criteria: [] }) as Delivery;
  const data = (deliveries: Delivery[]) =>
    ({ deliveries, isLoading: false, hasError: false, refetch: vi.fn() }) as unknown as UseOrderDeliveriesResult;

  it("groups them under their milestone, numbered from #1 in each", () => {
    render(
      <DeliveriesTab
        order={ORDER}
        data={data([delivery("dlv_1", 1, "mil_1"), delivery("dlv_2", 2, "mil_1"), delivery("dlv_3", 1, "mil_2")])}
        isSeller={false}
        freelancerName="Mateo"
      />
    );
    const first = screen.getByRole("region", { name: "Milestone 1 of 2: Wireframes" });
    expect(first).toHaveTextContent("Paid: its final files are open to the client.");
    expect(within(first).getAllByText(/Delivery #/).map((p) => p.textContent)).toEqual(["Delivery #1", "Delivery #2"]);
    const second = screen.getByRole("region", { name: "Milestone 2 of 2: Final designs" });
    expect(within(second).getByText("Delivery #1")).toBeInTheDocument();
  });

  it("the current milestone without deliveries says so, and later ones are not shown", () => {
    const three = { ...ORDER, milestones: [WIREFRAMES, DESIGNS, { ...DESIGNS, id: "mil_3", milestoneRef: "m3", onChainIndex: 2, title: "Launch" }] } as Order;
    render(<DeliveriesTab order={three} data={data([delivery("dlv_1", 1, "mil_1")])} isSeller={false} freelancerName="Mateo" />);
    expect(screen.getByRole("region", { name: "Milestone 2 of 3: Final designs" })).toHaveTextContent("No deliveries for this milestone yet.");
    expect(screen.queryByRole("region", { name: /Launch/ })).not.toBeInTheDocument();
  });
});

describe("hand-over to the next milestone", () => {
  it("says which milestone was released and which one is next, once the order moves on", () => {
    const before = { ...ORDER, nextActionMilestoneRef: "m1", milestones: [{ ...WIREFRAMES, status: "OPEN" }, DESIGNS] } as Order;
    const { result, rerender } = renderHook(({ order }) => useMilestoneHandOver(order), { initialProps: { order: before } });
    expect(result.current.message).toBeNull();
    rerender({ order: ORDER });
    expect(result.current.message).toBe(`Milestone released: Wireframes. Next: Final designs, due ${formatDate(DESIGNS.dueAt ?? "")}.`);
  });

  it("says nothing on the first read", () => {
    const { result } = renderHook(() => useMilestoneHandOver(ORDER));
    expect(result.current.message).toBeNull();
  });
});
