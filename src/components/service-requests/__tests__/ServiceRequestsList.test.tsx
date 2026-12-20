import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FreelancerRequests } from "@/components/service-requests";
import { ServiceRequestsList } from "@/components/service-requests/ServiceRequestsList";
import { acceptServiceRequest, declineServiceRequest, getServiceRequest } from "@/lib/api/service-requests";
import { useAuthStore } from "@/stores/auth-store";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { NOW, buildRequest, inHours } from "./fixtures";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/api/service-requests", () => ({
  acceptServiceRequest: vi.fn(),
  declineServiceRequest: vi.fn(),
  getServiceRequest: vi.fn(),
  cancelServiceRequest: vi.fn(),
}));
const accept = vi.mocked(acceptServiceRequest);
const decline = vi.mocked(declineServiceRequest);

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const fail = (code?: string) => accept.mockRejectedValueOnce(Object.assign(new Error("no"), { code, status: 409 }));

function show(overrides: Partial<ServiceRequestDetails> = {}) {
  const onChanged = vi.fn();
  render(<ServiceRequestsList requests={[buildRequest(overrides)]} onChanged={onChanged} />);
  return { onChanged };
}

describe("ServiceRequestsList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    useAuthStore.setState({ token: "t" });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [40, "40h 0m left to answer", "text-tone-neutral-fg"],
    [5.5, "5h 30m left to answer", "text-tone-warning-fg"],
    [0.5, "30m left to answer", "text-tone-danger-fg"],
  ])("with %s hours left: %s", (hours, text, tone) => {
    show({ expiresAt: inHours(hours) });
    expect(screen.getByText(text)).toHaveClass(tone);
  });

  it("a request past its time can't be answered", () => {
    show({ expiresAt: inHours(-1) });
    expect(screen.getByText("Expired")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers no more text when all of it fits", () => {
    show();
    expect(screen.queryByRole("button", { name: "Read more" })).not.toBeInTheDocument();
  });

  it("cuts a long text until it is opened", () => {
    const height = vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(200);
    show({ requirements: "word ".repeat(80) });
    const text = screen.getByText(/^word word/);
    expect(text).toHaveClass("line-clamp-3");
    click("Read more");
    expect(text).not.toHaveClass("line-clamp-3");
    height.mockRestore();
  });

  it("accepts with the service's days and opens the order", async () => {
    accept.mockResolvedValueOnce({ request: buildRequest(), order: { id: "ord_1", status: "ORDER_CREATED" } });
    show();
    click("Accept");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "An order will be created and Mateo Ruiz will have 72 hours to lock the payment."
    );
    click("Accept request");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/orders/ord_1"));
    expect(accept).toHaveBeenCalledWith("t", "srq_1", {}, expect.any(String));
  });

  it("proposes another date", async () => {
    accept.mockResolvedValueOnce({ request: buildRequest(), order: { id: "ord_1", status: "ORDER_CREATED" } });
    show();
    click("Accept");
    fireEvent.click(screen.getByLabelText("Propose another date"));
    click("Accept request");
    await waitFor(() => expect(accept).toHaveBeenCalled());
    expect(accept.mock.calls[0][2]).toEqual({ deliveryDate: inHours(5 * 24) });
  });

  it("says when the price changed, and accepts at the new one", async () => {
    accept.mockResolvedValueOnce({ request: buildRequest(), order: { id: "ord_1", status: "ORDER_CREATED" } });
    show({ priceAtRequest: "250.00" });
    click("Accept");
    expect(screen.getByRole("dialog")).toHaveTextContent("The order will use $280.00 USDC; the client saw $250.00 USDC.");
    click("Accept request");
    await waitFor(() => expect(accept.mock.calls[0][2]).toEqual({ confirmPrice: true }));
  });

  it.each([
    ["REQUEST_EXPIRED", null, "This request expired before you answered it."],
    ["SERVICE_NOT_AVAILABLE", null, "This service is paused. Make it active to accept the request."],
    ["INVALID_STATE", { status: "CANCELLED" as const }, "The client cancelled this request."],
    ["INVALID_STATE", { status: "DECLINED" as const }, "This request was already answered."],
    [undefined, null, "We couldn't save your answer. Try again."],
  ])("accepting fails with %s %j", async (code, current, text) => {
    fail(code);
    if (current) vi.mocked(getServiceRequest).mockResolvedValueOnce(buildRequest(current));
    show();
    click("Accept");
    click("Accept request");
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(push).not.toHaveBeenCalled();
  });

  it("opens the order when it was accepted in another tab", async () => {
    fail("INVALID_STATE");
    vi.mocked(getServiceRequest).mockResolvedValueOnce(buildRequest({ status: "ACCEPTED", orderId: "ord_9" }));
    show();
    click("Accept");
    click("Accept request");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/orders/ord_9"));
  });

  it("a retry after a lost reply sends the same key", async () => {
    fail();
    fail();
    show();
    click("Accept");
    click("Accept request");
    await screen.findByRole("alert");
    click("Accept request");
    await waitFor(() => expect(accept).toHaveBeenCalledTimes(2));
    expect(accept.mock.calls[1][3]).toBe(accept.mock.calls[0][3]);
    await screen.findByRole("alert");
  });

  it("declines with a reason and a message", async () => {
    decline.mockResolvedValueOnce(buildRequest({ status: "DECLINED" }));
    const { onChanged } = show();
    click("Decline");
    expect(screen.getByRole("button", { name: "Decline request" })).toBeDisabled();
    fireEvent.click(screen.getByLabelText("I'm fully booked"));
    fireEvent.change(screen.getByLabelText("Message (optional)"), { target: { value: "Free in January." } });
    click("Decline request");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(decline).toHaveBeenCalledWith("t", "srq_1", "I'm fully booked. Free in January.");
    expect(onChanged).toHaveBeenCalledTimes(1);
  });
});

describe("FreelancerRequests", () => {
  const data = { isLoading: false, hasError: false, refetch: vi.fn() };

  it("separates what waits from the past", () => {
    render(
      <FreelancerRequests
        data={{
          ...data,
          requests: [
            buildRequest({ expiresAt: new Date(Date.now() + 3_600_000).toISOString() }),
            buildRequest({ id: "srq_2", status: "DECLINED" }),
          ],
        }}
      />
    );
    expect(within(screen.getByRole("region", { name: "Waiting for your answer" })).getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Past requests" })).toHaveTextContent("Declined");
  });

  it("explains an empty list, and offers to retry a failed one", () => {
    const { unmount } = render(<FreelancerRequests data={{ ...data, requests: [] }} />);
    expect(screen.getByText("No requests yet")).toBeInTheDocument();
    unmount();
    render(<FreelancerRequests data={{ ...data, hasError: true, requests: [] }} />);
    expect(screen.getByText("We couldn't load your requests.")).toBeInTheDocument();
  });
});
