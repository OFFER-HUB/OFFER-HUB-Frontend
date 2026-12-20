import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderProgressStepper } from "@/components/orders/OrderProgressStepper";
import type { OrderProgress } from "@/lib/orders/progress";

const show = (progress: Partial<OrderProgress>): string[] => {
  render(<OrderProgressStepper progress={{ index: 2, marker: null, revision: null, isTerminal: false, ...progress }} />);
  return screen.getAllByRole("listitem").map((li) => li.querySelector(".sr-only")?.textContent ?? "");
};
const current = (): HTMLElement[] => screen.getAllByRole("listitem").filter((li) => li.getAttribute("aria-current") === "step");

describe("OrderProgressStepper", () => {
  it("has six steps and one current", () => {
    expect(show({})).toEqual([
      "Agreed, completed",
      "Funded, completed",
      "In progress, current",
      "Delivered, not started",
      "Approved, not started",
      "Paid, not started",
    ]);
    expect(current()).toHaveLength(1);
    expect(screen.getByText("Step 3 of 6")).toBeInTheDocument();
  });

  it("marks the round of changes on the current step", () => {
    expect(show({ revision: { round: 1, allowed: 2 } })[2]).toBe("In progress, current, changes requested round 1 of 2");
    expect(current()[0]).toHaveTextContent("Rev 1/2");
  });

  it("marks a dispute on the step it was on", () => {
    expect(show({ index: 3, marker: "dispute" })[3]).toBe("Delivered, current, dispute");
    expect(current()[0]).toHaveTextContent("Dispute");
  });

  it("a paid order has every step done", () => {
    expect(show({ index: 5, isTerminal: true }).every((text) => text.endsWith(", completed"))).toBe(true);
    expect(current()).toHaveLength(1);
  });

  it("a refunded order doesn't reach the end", () => {
    const steps = show({ marker: "refunded", isTerminal: true });
    expect(steps[2]).toBe("In progress, current, refunded");
    expect(steps[5]).toBe("Paid, not started");
  });
});
