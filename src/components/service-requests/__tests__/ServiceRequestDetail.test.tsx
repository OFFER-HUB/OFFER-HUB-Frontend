import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceRequestDetail } from "@/components/service-requests/ServiceRequestDetail";
import { cancelServiceRequest } from "@/lib/api/service-requests";
import { useAuthStore } from "@/stores/auth-store";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { NOW, buildRequest, inHours } from "./fixtures";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/api/service-requests", () => ({ cancelServiceRequest: vi.fn() }));
const cancel = vi.mocked(cancelServiceRequest);

function show(overrides: Partial<ServiceRequestDetails> = {}) {
  const onChanged = vi.fn();
  const { container } = render(<ServiceRequestDetail request={buildRequest(overrides)} onChanged={onChanged} />);
  return { container, onChanged };
}

describe("ServiceRequestDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    useAuthStore.setState({ token: "t" });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("waiting: the time left, and cancelling asks first", async () => {
    cancel.mockResolvedValueOnce(buildRequest({ status: "CANCELLED" }));
    const { container, onChanged } = show();
    expect(screen.getByRole("heading", { name: "Waiting for Laura Méndez" })).toBeInTheDocument();
    expect(container).toHaveTextContent("They have 1d 16h to answer. You won't be charged until they accept.");
    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    expect(cancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Cancel request" })[1]);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(cancel).toHaveBeenCalledWith("t", "srq_1");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("says so when it was answered meanwhile", async () => {
    cancel.mockRejectedValueOnce(Object.assign(new Error("no"), { code: "INVALID_STATE", status: 409 }));
    show();
    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Cancel request" })[1]);
    expect(await screen.findByRole("alert")).toHaveTextContent("This request was answered while you were here.");
  });

  it("accepted: goes to the order", () => {
    const { container } = show({ status: "ACCEPTED", orderId: "ord_1" });
    expect(screen.getByRole("heading", { name: "Laura Méndez accepted" })).toBeInTheDocument();
    expect(container).toHaveTextContent("Lock the payment within 72 hours to start.");
    expect(screen.getByRole("link", { name: "Go to order" })).toHaveAttribute("href", "/app/orders/ord_1");
  });

  it("declined: the reason, and other services", () => {
    const { container } = show({ status: "DECLINED", declineReason: "I'm fully booked." });
    expect(container).toHaveTextContent("I'm fully booked.You weren't charged.");
    expect(screen.getByRole("link", { name: "Find similar services" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Request again" })).not.toBeInTheDocument();
  });

  it("expired, even before the API marks it: can be requested again", () => {
    show({ expiresAt: inHours(-1) });
    expect(screen.getByRole("heading", { name: "Laura Méndez didn't answer in time" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Request again" })).toHaveAttribute("href", "/marketplace/services/svc_1?request=1");
    expect(screen.queryByRole("button", { name: "Cancel request" })).not.toBeInTheDocument();
  });
});
