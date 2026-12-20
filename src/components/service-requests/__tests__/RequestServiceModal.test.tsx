import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestServiceModal } from "@/components/service-requests/RequestServiceModal";
import { createServiceRequest } from "@/lib/api/service-requests";
import { useAuthStore } from "@/stores/auth-store";
import { SERVICE, buildRequest } from "./fixtures";

vi.mock("@/lib/api/service-requests", () => ({ createServiceRequest: vi.fn() }));
const create = vi.mocked(createServiceRequest);

const TEXT = "A landing page for our cafe, with three sections.";
const send = () => fireEvent.click(screen.getByRole("button", { name: "Send request" }));
const write = (value: string) => fireEvent.change(screen.getByLabelText("What do you need?"), { target: { value } });
const fail = (status: number, code?: string, details?: object) =>
  create.mockRejectedValueOnce(Object.assign(new Error("no"), { status, code, details }));

describe("RequestServiceModal", () => {
  const onClose = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    useAuthStore.setState({ token: "t" });
    render(<RequestServiceModal service={SERVICE} onClose={onClose} />);
  });

  it("shows the terms and that nothing is charged yet", () => {
    expect(screen.getByText("Landing page · $280.00 USDC · 5 days")).toBeInTheDocument();
    expect(screen.getByText("You won't be charged now. Laura Méndez has 48 hours to accept.")).toBeInTheDocument();
  });

  it("asks for 20 characters, not counting spaces around", () => {
    write(`  short text${" ".repeat(30)}`);
    send();
    expect(screen.getByRole("alert")).toHaveTextContent("Describe what you need (at least 20 characters).");
    expect(create).not.toHaveBeenCalled();
  });

  it("sends the request and links to it, without leaving by itself", async () => {
    create.mockResolvedValueOnce(buildRequest());
    write(TEXT);
    send();
    expect(await screen.findByRole("dialog", { name: "Request sent" })).toHaveTextContent(
      "Laura Méndez has 48h to accept. You won't be charged until they accept."
    );
    expect(create).toHaveBeenCalledWith("t", "svc_1", { requirements: TEXT }, expect.any(String));
    expect(screen.getByRole("link", { name: "View request" })).toHaveAttribute("href", "/app/requests/srq_1");
    fireEvent.click(screen.getByRole("button", { name: "Keep browsing" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a retry keeps its key, and another text gets a new one", async () => {
    fail(500);
    fail(500);
    create.mockResolvedValueOnce(buildRequest());
    write(TEXT);
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't send your request. Try again.");
    send();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    await screen.findByRole("button", { name: "Send request" });
    write(`${TEXT} In Spanish.`);
    send();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(3));
    const [first, second, third] = create.mock.calls.map((call) => call[3]);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
    await screen.findByRole("dialog", { name: "Request sent" });
  });

  it("links to the request that is already waiting", async () => {
    fail(409, "REQUEST_ALREADY_OPEN", { requestId: "srq_old" });
    write(TEXT);
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("You already have a pending request for this service.");
    expect(screen.getByRole("link", { name: "View request" })).toHaveAttribute("href", "/app/requests/srq_old");
  });

  it.each([
    [403, undefined, "You can't request your own service."],
    [409, "SERVICE_NOT_AVAILABLE", "This service isn't available right now."],
  ])("explains a %s %s", async (status, code, text) => {
    fail(status, code);
    write(TEXT);
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });
});
