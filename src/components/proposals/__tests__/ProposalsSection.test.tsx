import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProposalsSection } from "@/components/proposals/ProposalsSection";
import { useOfferProposals } from "@/hooks/useOfferProposals";
import type { Application } from "@/types/application.types";

const getOfferApplications = vi.fn();
const shortlistApplication = vi.fn();
const updateApplicationStatus = vi.fn();
vi.mock("@/lib/api/applications", () => ({
  getOfferApplications: (...a: unknown[]) => getOfferApplications(...a),
  shortlistApplication: (...a: unknown[]) => shortlistApplication(...a),
  updateApplicationStatus: (...a: unknown[]) => updateApplicationStatus(...a),
}));
vi.mock("@/stores/auth-store", () => ({ useAuthStore: (pick: (s: { token: string }) => unknown) => pick({ token: "tok" }) }));

const LAURA: Application = {
  id: "app_1",
  offerId: "ofr_1",
  freelancerId: "usr_l",
  coverLetter: "I've designed 30+ cafe brands.",
  proposedRate: "280.00",
  proposedDeliveryDays: 5,
  status: "PENDING",
  createdAt: "2026-12-20T10:00:00Z",
  updatedAt: "",
  freelancer: { id: "usr_l", firstName: "Laura", lastName: "M.", professionalTitle: "Web developer", averageRating: 4.9, totalReviews: 12, completedOrders: 12, onTimeRate: 100 },
};
const PEDRO: Application = {
  ...LAURA,
  id: "app_2",
  freelancerId: "usr_p",
  proposedRate: "200.00",
  proposedDeliveryDays: 7,
  createdAt: "2026-12-19T10:00:00Z",
  freelancer: { id: "usr_p", firstName: "Pedro", lastName: "R.", averageRating: null, totalReviews: 0, completedOrders: 0, onTimeRate: null },
};

function Harness({ isJobOpen = true, onChoose = vi.fn() }: { isJobOpen?: boolean; onChoose?: (p: Application) => void }) {
  const data = useOfferProposals({ offerId: "ofr_1", budget: "300.00", jobDays: 7 });
  return <ProposalsSection data={data} budget="300.00" jobDays={7} isJobOpen={isJobOpen} onChoose={onChoose} jobUrl="http://x/marketplace/offers/ofr_1" />;
}

/** Both layouts render; the table is the wide-screen one. */
const table = () => screen.getByRole("table");
const row = (name: string) => within(table()).getByRole("link", { name: new RegExp(name) }).closest("tr") as HTMLElement;

beforeEach(() => {
  getOfferApplications.mockReset().mockResolvedValue([LAURA, PEDRO]);
  shortlistApplication.mockReset();
  updateApplicationStatus.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("ProposalsSection", () => {
  it("compares freelancers with their profile and track record, and never shows an email", async () => {
    const { container } = render(<Harness />);
    expect(await screen.findByRole("heading", { name: "Proposals (2)" })).toBeInTheDocument();
    const laura = row("Laura M.");
    expect(laura).toHaveTextContent("Web developer");
    expect(laura).toHaveTextContent("$280.00 USDC");
    expect(laura).toHaveTextContent("5 days");
    expect(laura).toHaveTextContent("4.9 (12)");
    expect(laura).toHaveTextContent("100%");
    expect(within(laura).getByRole("link", { name: /Laura M\./ })).toHaveAttribute("href", "/marketplace/freelancers/usr_l");
    expect(row("Pedro R.")).toHaveTextContent("New");
    expect(container.textContent).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });

  it("sorts by price and marks the sorted column", async () => {
    render(<Harness />);
    await screen.findByRole("table");
    fireEvent.change(screen.getAllByLabelText("Sort by")[0], { target: { value: "price-asc" } });
    const names = within(table()).getAllByRole("link", { name: /profile/ }).map((l) => l.textContent);
    expect(names).toEqual(["Pedro R.", "Laura M."]);
    expect(within(table()).getByRole("columnheader", { name: "Price" })).toHaveAttribute("aria-sort", "ascending");
  });

  it("shortlists at once, and the filter counts it", async () => {
    shortlistApplication.mockResolvedValue({ id: "app_1", status: "SHORTLISTED" });
    render(<Harness />);
    await screen.findByRole("table");
    fireEvent.click(within(row("Laura M.")).getByRole("button", { name: "Shortlist" }));
    expect(within(row("Laura M.")).getByRole("button", { name: "Shortlisted" })).toHaveAttribute("aria-pressed", "true");
    expect(shortlistApplication).toHaveBeenCalledWith("tok", "app_1", true);
    fireEvent.click(screen.getAllByRole("button", { name: "Shortlisted (1)" })[0]);
    expect(within(table()).queryByText("Pedro R.")).not.toBeInTheDocument();
  });

  it("chooses from the row", async () => {
    const onChoose = vi.fn();
    render(<Harness onChoose={onChoose} />);
    await screen.findByRole("table");
    fireEvent.click(within(row("Laura M.")).getByRole("button", { name: "Choose" }));
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ id: "app_1" }));
  });

  it("a job that is not open has no Choose or Shortlist", async () => {
    render(<Harness isJobOpen={false} />);
    await screen.findByRole("table");
    expect(within(table()).queryByRole("button", { name: "Choose" })).not.toBeInTheDocument();
    expect(within(table()).queryByRole("button", { name: "Shortlist" })).not.toBeInTheDocument();
  });

  it("declines with a confirmation, and shows a failure under the row", async () => {
    updateApplicationStatus.mockRejectedValue(new Error("This proposal was withdrawn"));
    render(<Harness />);
    await screen.findByRole("table");
    fireEvent.click(within(row("Laura M.")).getByRole("button", { name: "More actions for Laura M." }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Not a fit" }));
    expect(screen.getByText("Laura M. will be told the client chose not to continue with their proposal.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mark as not a fit" }));
    expect((await screen.findAllByRole("alert")).map((a) => a.textContent)).toContain("This proposal was withdrawn");
  });

  it("says so when there are no proposals, or the list fails", async () => {
    getOfferApplications.mockResolvedValue([]);
    const { unmount } = render(<Harness />);
    expect(await screen.findByText("No proposals yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy job link" })).toBeInTheDocument();
    unmount();
    getOfferApplications.mockRejectedValue(new Error("down"));
    render(<Harness />);
    expect(await screen.findByText("We couldn't load the proposals.")).toBeInTheDocument();
  });
});

describe("useOfferProposals", () => {
  it("puts a refused shortlist back, keeps the error on the row and reads the job again on 409", async () => {
    shortlistApplication.mockRejectedValue(Object.assign(new Error("A proposal was already chosen"), { status: 409 }));
    const { result } = renderHook(() => useOfferProposals({ offerId: "ofr_1", budget: "300.00" }));
    await waitFor(() => expect(result.current.proposals).toHaveLength(2));
    await act(() => result.current.toggleShortlist("app_1"));
    expect(result.current.proposals.find((p) => p.id === "app_1")?.status).toBe("PENDING");
    expect(result.current.rowErrors).toEqual({ app_1: "A proposal was already chosen" });
    expect(getOfferApplications).toHaveBeenCalledTimes(2);
  });
});
