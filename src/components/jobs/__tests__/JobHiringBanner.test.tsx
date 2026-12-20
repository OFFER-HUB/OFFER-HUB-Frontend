import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JobHiringBanner } from "@/components/jobs/JobHiringBanner";
import type { Application, ApplicationStatus } from "@/types/application.types";
import type { OfferStatus } from "@/types/client-offer.types";

const getOrderById = vi.fn();
vi.mock("@/lib/api/orders", () => ({ getOrderById: (...a: unknown[]) => getOrderById(...a) }));

const app = (status: ApplicationStatus, orderId: string | null = "ord_1", id = "app_1") =>
  ({ id, status, orderId, freelancer: { id: "usr_1", firstName: "Laura", lastName: "Méndez" } }) as Application;
const order = (status: string, extra = {}) => ({ id: "ord_1", status, createdAt: "2026-12-01T00:00:00Z", ...extra });
const banner = (status: OfferStatus, applications: Application[]) =>
  render(<JobHiringBanner offer={{ id: "ofr_1", status }} applications={applications} token="tok" />);

const EXPIRED = "The payment window expired. Your job is open again.";

describe("JobHiringBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    getOrderById.mockReset();
  });

  it("asks for the payment of the chosen proposal, with the time left", async () => {
    const paymentDueAt = new Date(Date.now() + 71 * 3_600_000 + 59.5 * 60_000).toISOString();
    getOrderById.mockResolvedValue(order("ORDER_CREATED", { paymentDueAt }));
    banner("HIRING", [app("CHOSEN"), app("ON_HOLD", null, "app_2")]);
    expect(await screen.findByText("Payment due in 71 hours 59 minutes")).toBeInTheDocument();
    expect(screen.getByRole("heading")).toHaveTextContent(/^You chose Laura Méndez\. Lock the payment by .+ to start\.$/);
    expect(screen.getByRole("link", { name: "Go to order" })).toHaveAttribute("href", "/app/orders/ord_1");
  });

  it("still links to the order when it can't be loaded", async () => {
    getOrderById.mockRejectedValue(new Error("down"));
    banner("HIRING", [app("CHOSEN")]);
    await waitFor(() => expect(getOrderById).toHaveBeenCalled());
    expect(screen.getByText("You chose Laura Méndez. Lock the payment to start.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to order" })).toBeInTheDocument();
  });

  it("says the job is open again after the order expired, until it is dismissed", async () => {
    getOrderById.mockResolvedValue(order("EXPIRED"));
    const { unmount } = banner("ACTIVE", [app("SHORTLISTED")]);
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();

    unmount();
    getOrderById.mockClear();
    banner("ACTIVE", [app("SHORTLISTED")]);
    await waitFor(() => expect(getOrderById).toHaveBeenCalled());
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
  });

  it.each([
    ["SHORTLISTED", "You cancelled the order with Laura Méndez. Your job is open again."],
    ["WITHDRAWN", "Laura Méndez withdrew their proposal. Your job is open again."],
  ] as const)("explains a cancelled order when the proposal is %s", async (status, text) => {
    getOrderById.mockResolvedValue(order("CANCELLED"));
    banner("ACTIVE", [app(status)]);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("talks about the latest order when more than one fell through", async () => {
    getOrderById.mockImplementation((_token: string, id: string) =>
      Promise.resolve(
        id === "ord_2"
          ? order("EXPIRED", { id, createdAt: "2026-12-09T00:00:00Z" })
          : order("CANCELLED", { id })
      )
    );
    banner("ACTIVE", [app("SHORTLISTED"), app("SHORTLISTED", "ord_2", "app_2")]);
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
  });

  it("shows nothing on a job where nobody was chosen, or already filled", () => {
    const { container, rerender } = banner("ACTIVE", [app("PENDING", null)]);
    expect(container).toBeEmptyDOMElement();
    rerender(<JobHiringBanner offer={{ id: "ofr_1", status: "FILLED" }} applications={[app("HIRED")]} token="tok" />);
    expect(container).toBeEmptyDOMElement();
    expect(getOrderById).not.toHaveBeenCalled();
  });
});
