import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { HIGHLIGHT_MS, proposalCardId, useHighlightedProposal } from "@/hooks/useHighlightedProposal";
import type { Application } from "@/types/application.types";

let search = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

const getApplicationById = vi.fn();
vi.mock("@/lib/api/applications", () => ({
  getApplicationById: (...args: unknown[]) => getApplicationById(...args),
}));

const app = (id: string): Application =>
  ({ id, offerId: "off_1", status: "PENDING", coverLetter: "", createdAt: "", updatedAt: "" }) as unknown as Application;

function Harness({
  applications,
  showAll = vi.fn(),
  prepend = vi.fn(),
}: {
  applications: Application[];
  showAll?: () => void;
  prepend?: (a: Application) => void;
}): React.JSX.Element {
  const active = useHighlightedProposal({ token: "t", applications, isLoading: false, showAll, prepend });
  return (
    <ul>
      {applications.map((a) => (
        <li key={a.id} id={proposalCardId(a.id)} data-active={a.id === active}>
          <h3 data-proposal-heading tabIndex={-1}>{a.id}</h3>
        </li>
      ))}
    </ul>
  );
}

describe("useHighlightedProposal (H-07)", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = scrollIntoView;
    scrollIntoView.mockClear();
    getApplicationById.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    search = "";
  });

  it("shows every status, scrolls to the proposal, focuses it and rings it for 2 seconds", () => {
    search = "highlight=app_2";
    const showAll = vi.fn();
    render(<Harness applications={[app("app_1"), app("app_2")]} showAll={showAll} />);

    expect(showAll).toHaveBeenCalled();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "center" });
    expect(screen.getByText("app_2")).toHaveFocus();
    expect(document.getElementById(proposalCardId("app_2"))).toHaveAttribute("data-active", "true");

    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_MS);
    });
    expect(document.getElementById(proposalCardId("app_2"))).toHaveAttribute("data-active", "false");
  });

  it("fetches a proposal the list left out and puts it on top", async () => {
    search = "highlight=app_9";
    const missing = app("app_9");
    getApplicationById.mockResolvedValue(missing);
    const prepend = vi.fn();
    render(<Harness applications={[app("app_1")]} prepend={prepend} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(getApplicationById).toHaveBeenCalledWith("t", "app_9");
    expect(prepend).toHaveBeenCalledWith(missing);
  });

  it("does nothing without a highlight", () => {
    const showAll = vi.fn();
    render(<Harness applications={[app("app_1")]} showAll={showAll} />);
    expect(showAll).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
