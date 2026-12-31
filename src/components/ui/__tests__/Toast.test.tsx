import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Toast } from "@/components/ui/Toast";

describe("Toast", () => {
  it("announces the message and offers its action as a real link", () => {
    render(
      <Toast
        message="Proposal sent."
        action={{ label: "View proposal", href: "/app/freelancer/applications?highlight=app_1" }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("Proposal sent.");
    expect(screen.getByRole("link", { name: "View proposal" })).toHaveAttribute(
      "href",
      "/app/freelancer/applications?highlight=app_1"
    );
  });

  it("stays longer when it has a link, so the keyboard can reach it", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Toast message="Proposal sent." action={{ label: "View proposal", href: "/x" }} onClose={onClose} />);
    vi.advanceTimersByTime(3500);
    expect(onClose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5000);
    expect(onClose).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("uses an alert for errors and labels the close button", () => {
    render(<Toast message="Failed" type="error" onClose={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });
});
