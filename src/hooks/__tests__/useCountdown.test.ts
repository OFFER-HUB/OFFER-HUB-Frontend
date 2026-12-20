import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCountdown } from "@/hooks/useCountdown";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [4 * 24 * HOUR + 6 * HOUR + 5 * MINUTE, "4d 6h", false],
    [24 * HOUR, "1d 0h", false],
    [6 * HOUR + 20 * MINUTE, "6h 20m", true],
    [12 * MINUTE, "12m", true],
    [20_000, "1m", true],
  ])("%i ms left reads %s", (ms, label, isUrgent) => {
    const { result } = renderHook(() => useCountdown(inMs(ms)));
    expect(result.current).toMatchObject({ label, isUrgent, isPast: false });
  });

  it("ticks every second in the last hour and ends as overdue", () => {
    const at = inMs(61_000);
    const { result } = renderHook(() => useCountdown(at));
    act(() => void vi.advanceTimersByTime(59_000));
    expect(result.current.isPast).toBe(false);
    act(() => void vi.advanceTimersByTime(2_000));
    expect(result.current).toMatchObject({ label: "Overdue", isPast: true, msLeft: 0 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([null, undefined, "not a date"])("counts nothing for %s", (at) => {
    const { result } = renderHook(() => useCountdown(at));
    expect(result.current).toEqual({ msLeft: null, label: null, isUrgent: false, isPast: false });
  });
});
