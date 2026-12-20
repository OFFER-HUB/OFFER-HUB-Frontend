import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderHeaderMenu } from "../OrderHeaderMenu";
import { OrderLiveIndicator } from "../OrderLiveIndicator";

const START = new Date(2026, 10, 26, 15, 42);
const base = { lastUpdatedAt: START, version: "1", isRefreshing: false };

describe("OrderLiveIndicator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ages while the page is open", () => {
    render(<OrderLiveIndicator {...base} mode="live" />);
    expect(screen.getByText("Updated just now")).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(2 * 60_000));
    expect(screen.getByText("Updated 2 min ago")).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(60 * 60_000));
    expect(screen.getByText("Updated at 3:42 PM")).toBeInTheDocument();
  });

  it.each([
    ["connecting", false, "Connecting…"],
    ["polling", false, "Updated just now · checking every 30s"],
    ["paused", false, "Updated just now"],
    ["live", true, "Updating…"],
  ] as const)("%s, refreshing %s: %s", (mode, isRefreshing, text) => {
    render(<OrderLiveIndicator {...base} mode={mode} isRefreshing={isRefreshing} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("announces a change in the order, not every read", () => {
    const { rerender } = render(<OrderLiveIndicator {...base} mode="live" />);
    const status = screen.getByRole("status");
    rerender(<OrderLiveIndicator {...base} mode="live" lastUpdatedAt={new Date()} />);
    expect(status).toBeEmptyDOMElement();
    rerender(<OrderLiveIndicator {...base} mode="live" version="2" />);
    expect(status).toHaveTextContent("Order updated");
  });
});

describe("OrderHeaderMenu", () => {
  it("refreshes from the menu and gives the focus back", () => {
    const onRefresh = vi.fn();
    render(<OrderHeaderMenu onRefresh={onRefresh} isRefreshing={false} />);
    const button = screen.getByRole("button", { name: "Order options" });
    fireEvent.click(button);
    const item = screen.getByRole("menuitem", { name: "Refresh now" });
    expect(item).toHaveFocus();
    fireEvent.click(item);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("opens with the arrow key, and closes with Escape or a click outside", () => {
    render(<OrderHeaderMenu onRefresh={vi.fn()} isRefreshing={false} />);
    const button = screen.getByRole("button", { name: "Order options" });
    fireEvent.keyDown(button, { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("menuitem"), { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
    fireEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("can't refresh twice at once", () => {
    const onRefresh = vi.fn();
    render(<OrderHeaderMenu onRefresh={onRefresh} isRefreshing />);
    fireEvent.click(screen.getByRole("button", { name: "Order options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Refreshing…" }));
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
