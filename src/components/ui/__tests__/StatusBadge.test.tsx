import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "@/components/ui/StatusBadge";

describe("StatusBadge", () => {
  it.each([
    ["neutral", "EXPIRED", "Expired"],
    ["warning", "ORDER_CREATED", "Awaiting payment"],
    ["info", "ESCROW_FUNDING", "Securing funds"],
    ["primary", "IN_PROGRESS", "In progress"],
    ["danger", "DISPUTED", "In dispute"],
    ["success", "COMPLETED", "Completed"],
  ])("renders the %s tone", (tone, status, label) => {
    render(<StatusBadge kind="order" status={status} />);
    expect(screen.getByText(label)).toHaveClass(
      `bg-tone-${tone}-bg`,
      `text-tone-${tone}-fg`,
      "text-[13px]",
      "whitespace-nowrap"
    );
  });

  it("has a small size", () => {
    render(<StatusBadge kind="job" status="ACTIVE" size="sm" />);
    expect(screen.getByText("Open")).toHaveClass("text-[12px]", "px-2");
  });
});
