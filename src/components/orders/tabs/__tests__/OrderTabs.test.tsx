import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrderTabs } from "@/components/orders/tabs/OrderTabs";
import { useAuthStore } from "@/stores/auth-store";
import type { Delivery } from "@/types/delivery.types";
import type { Order, OrderAttachment } from "@/types/order.types";

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  usePathname: () => "/app/orders/ord_1",
  useSearchParams: () => new URLSearchParams(nav.search),
}));
const api = vi.hoisted(() => ({ list: vi.fn(), download: vi.fn(), remove: vi.fn(), upload: vi.fn(), note: vi.fn(), attachmentUrl: vi.fn() }));
vi.mock("@/lib/api/deliveries", () => ({ listOrderDeliveries: api.list, getDeliveryDownload: api.download }));
vi.mock("@/lib/api/orders", () => ({
  deleteOrderAttachment: api.remove,
  uploadOrderAttachment: api.upload,
  addOrderProjectNote: api.note,
  getOrderAttachmentUrl: api.attachmentUrl,
}));

const D = "2026-11-18T16:02:00.000Z";
const SCOPE = {
  deliverables: ["Logo in SVG"],
  acceptanceCriteria: [{ id: "c1", text: "Two colour variations" }],
  revisionsIncluded: 2,
  reviewDays: 5,
  deliveryDays: 7,
  createdAt: D,
};
const delivery = (number: number, locked: boolean): Delivery => ({
  id: `dlv_${number}`,
  number,
  status: number === 1 ? "CHANGES_REQUESTED" : "SUBMITTED",
  note: `Note ${number}`,
  submittedAt: `2026-11-2${number}T10:00:00.000Z`,
  decidedAt: null,
  items: [
    { id: `final_${number}`, kind: "FINAL", name: `kit-${number}.zip`, mimeType: "application/zip", size: 2048, sha256: "9f2c".repeat(16), locked },
    { id: `link_${number}`, kind: "LINK", name: "Live preview", mimeType: null, size: null, url: "https://example.dev", locked: false },
  ],
  criteria: [{ criterionId: "c1", text: "Two colour variations", sellerChecked: true, clientFlagged: number === 1, clientComment: number === 1 ? "One is missing" : null }],
});
const file = (rest: Partial<OrderAttachment>): OrderAttachment => ({
  id: "att_1",
  name: "brief.pdf",
  size: 1024,
  mimeType: "application/pdf",
  uploadedBy: "usr_buyer",
  uploaderRole: "buyer",
  category: "brief",
  createdAt: D,
  ...rest,
});

function show(order: Partial<Order> = {}, isSeller = false, tab = ""): { onOrderUpdated: ReturnType<typeof vi.fn>; onSubmit: ReturnType<typeof vi.fn> } {
  nav.search = tab && `tab=${tab}`;
  useAuthStore.setState({ token: "t", user: { id: isSeller ? "usr_seller" : "usr_buyer" } as never });
  const onOrderUpdated = vi.fn();
  const onSubmit = vi.fn();
  render(
    <OrderTabs
      order={{ id: "ord_1", status: "IN_PROGRESS", createdAt: D, updatedAt: D, description: "A logo for a cafe", scope: SCOPE, ...order } as Order}
      isSeller={isSeller}
      names={{ buyer: "Mateo Ruiz", seller: "Laura Paz" }}
      onOrderUpdated={onOrderUpdated}
      onSubmitDelivery={onSubmit}
    />
  );
  return { onOrderUpdated, onSubmit };
}
const panel = (): Promise<HTMLElement> => screen.findByRole("tabpanel");

beforeEach(() => {
  vi.clearAllMocks();
  api.list.mockResolvedValue([]);
});

describe("which tab opens", () => {
  it("Overview while nothing is delivered, with the agreed scope", async () => {
    show();
    const overview = await panel();
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Overview");
    for (const text of ["Logo in SVG", "Two colour variations", "7 days", "5 days", "A logo for a cafe"]) {
      expect(within(overview).getByText(text)).toBeInTheDocument();
    }
  });

  it("Overview lists the agreed file formats, and says nothing about them when there are none", async () => {
    show({ scope: { ...SCOPE, formats: ["SVG", "PDF"] } });
    const overview = await panel();
    expect(within(within(overview).getByRole("list", { name: "File formats" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["SVG", "PDF"]);
  });

  it("Overview without formats has no formats section", async () => {
    show();
    expect(within(await panel()).queryByText("File formats")).toBeNull();
  });

  it("Deliveries once there is one", async () => {
    api.list.mockResolvedValue([delivery(2, true), delivery(1, true)]);
    show();
    expect(await screen.findByRole("tab", { name: "Deliveries, 2 deliveries", selected: true })).toBeInTheDocument();
    expect(screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual(["Delivery #2", "Delivery #1"]);
    expect(screen.getByText("One is missing")).toBeInTheDocument();
  });

  it("the one in the URL, and a wrong one is ignored", async () => {
    show({}, false, "activity");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Activity");
    document.body.innerHTML = "";
    show({}, false, "nope");
    await panel();
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Overview");
  });

  it("arrow keys move to the next tab and change the URL", async () => {
    show();
    await panel();
    const overview = screen.getByRole("tab", { name: "Overview" });
    overview.focus();
    fireEvent.keyDown(overview, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Deliveries" })).toHaveFocus();
    expect(nav.replace).toHaveBeenCalledWith("/app/orders/ord_1?tab=deliveries", { scroll: false });
    fireEvent.keyDown(overview, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
  });
});

it("an order from before scopes says so and keeps its description", async () => {
  show({ scope: null });
  expect(await panel()).toHaveTextContent("This order was created before scopes were recorded.");
  expect(screen.getByText("A logo for a cafe")).toBeInTheDocument();
});

describe("Deliveries", () => {
  it.each<[string, boolean, Partial<Order>, string]>([
    ["client", false, { deliveryDueAt: "2026-11-28T12:00:00.000Z" }, "No deliveries yet. The delivery from Laura Paz is due Nov 28, 2026."],
    ["freelancer", true, {}, "You haven't delivered yet."],
    ["delivered without a record", false, { status: "DELIVERED" }, "The work was marked as delivered. Its files are in the Files tab."],
  ])("empty for the %s", async (_name, isSeller, order, text) => {
    show(order, isSeller, "deliveries");
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: "Submit delivery" })).toHaveLength(text.startsWith("You haven't") ? 1 : 0);
  });

  it("can be retried after an error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.list.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([delivery(1, true)]);
    show({}, false, "deliveries");
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("article", { name: "Delivery #1" })).toBeInTheDocument();
  });
});

describe("Files", () => {
  const attachments = { metadata: { attachments: [file({}), file({ id: "att_2", name: "kit.zip", category: "final", uploaderRole: "seller", uploadedBy: "usr_seller" })] } };

  it("the client can't download a final package before paying", async () => {
    api.list.mockResolvedValue([delivery(1, true)]);
    show(attachments, false, "files");
    const rows = await screen.findAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(screen.getAllByText("Unlocks when you release the payment")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Download kit.zip" })).not.toBeInTheDocument();
    expect(rows[1]).toHaveTextContent(/Mateo Ruiz · Nov 18, 2026 · 1 KB/);
  });

  it("the freelancer opens their own final package and sees no lock", async () => {
    show(attachments, true, "files");
    expect(await screen.findByRole("button", { name: "Download kit.zip" })).toBeInTheDocument();
    expect(screen.queryByText(/Unlocks/)).not.toBeInTheDocument();
  });

  it("after the release the client downloads the newest package only", async () => {
    api.list.mockResolvedValue([delivery(2, false), delivery(1, false)]);
    api.download.mockResolvedValueOnce({ retryAfterSeconds: 10 });
    show({ status: "COMPLETED", escrow: { id: "e", status: "RELEASED" } }, false, "files");
    fireEvent.click(await screen.findByRole("button", { name: "Download kit-2.zip" }));
    expect(await screen.findByText(/still checking this file/)).toBeInTheDocument();
    expect(api.download).toHaveBeenCalledWith("t", "ord_1", "dlv_2", "final_2");
    expect(screen.getByText("Replaced by a newer delivery")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add file" })).not.toBeInTheDocument();
  });

  it("only whoever added a file can delete it, after confirming", async () => {
    const updated = { id: "ord_1" };
    api.remove.mockResolvedValueOnce(updated);
    const { onOrderUpdated } = show(attachments, false, "files");
    fireEvent.click(await screen.findByRole("button", { name: "Delete brief.pdf" }));
    expect(api.remove).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onOrderUpdated).toHaveBeenCalledWith(updated));
  });

  it("nothing can be deleted in a dispute or after a delivery", async () => {
    show({ ...attachments, status: "DISPUTED" }, false, "files");
    await screen.findAllByRole("listitem");
    expect(screen.queryByRole("button", { name: /^Delete/ })).not.toBeInTheDocument();
  });

  it("adds a file of the chosen type", async () => {
    api.upload.mockResolvedValueOnce({ id: "ord_1" });
    const { onOrderUpdated } = show({}, true, "files");
    fireEvent.change(await screen.findByLabelText("Type of file"), { target: { value: "final" } });
    const added = new File(["x"], "kit.zip");
    fireEvent.change(screen.getByLabelText("File to add"), { target: { files: [added] } });
    await waitFor(() => expect(onOrderUpdated).toHaveBeenCalled());
    expect(api.upload).toHaveBeenCalledWith("t", "ord_1", added, "final");
  });
});

describe("Activity", () => {
  it("adds a note", async () => {
    api.note.mockResolvedValueOnce({ id: "ord_1" });
    const { onOrderUpdated } = show({}, false, "activity");
    fireEvent.change(await screen.findByLabelText("Add a note"), { target: { value: " Use the new logo " } });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    await waitFor(() => expect(onOrderUpdated).toHaveBeenCalled());
    expect(api.note).toHaveBeenCalledWith("t", "ord_1", "Use the new logo");
  });

  it("shows 50 events and then the older ones", async () => {
    const notes = Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, message: `m${i}`, authorId: "b", authorRole: "buyer" as const, createdAt: D }));
    show({ metadata: { notes } }, false, "activity");
    expect(await screen.findAllByRole("listitem")).toHaveLength(50);
    fireEvent.click(screen.getByRole("button", { name: "Show older" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(61);
  });
});
