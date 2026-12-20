import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentCountdown } from "@/components/orders/PaymentCountdown";

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

describe("PaymentCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts down every minute and turns red under 24 hours", () => {
    render(<PaymentCountdown dueAt={inMinutes(24 * 60 + 1)} />);
    const chip = screen.getByText("24h 1m left").parentElement;
    expect(chip).not.toHaveClass("text-danger");
    act(() => void vi.advanceTimersByTime(120_000));
    expect(screen.getByText("23h 59m left").parentElement).toHaveClass("text-danger");
    expect(screen.getByText("Payment due in 23 hours 59 minutes")).toBeInTheDocument();
  });

  it("stops at the end", () => {
    render(<PaymentCountdown dueAt={inMinutes(1)} />);
    act(() => void vi.advanceTimersByTime(180_000));
    expect(screen.getByText("Payment time is over")).toBeInTheDocument();
  });

  it("shows nothing without a date", () => {
    const { container } = render(<PaymentCountdown dueAt={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
