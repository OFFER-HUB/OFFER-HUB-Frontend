import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useChooseProposal } from "@/hooks/useChooseProposal";

const push = vi.fn();
const router = { push };
const chooseApplication = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api/applications", () => ({ chooseApplication: (...a: unknown[]) => chooseApplication(...a) }));
vi.mock("@/stores/auth-store", () => ({ useAuthStore: (pick: (s: { token: string }) => unknown) => pick({ token: "tok" }) }));

const apiError = (status?: number, code?: string) => Object.assign(new Error("raw api text"), { status, code });
const keys = () => chooseApplication.mock.calls.map((call) => call[2]);

describe("useChooseProposal", () => {
  beforeEach(() => {
    push.mockReset();
    chooseApplication.mockReset().mockResolvedValue({ order: { id: "ord_1" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("goes to the new order as soon as it is created", async () => {
    const { result } = renderHook(() => useChooseProposal());
    await act(() => result.current.choose("app_1"));
    expect(chooseApplication).toHaveBeenCalledWith("tok", "app_1", expect.any(String));
    expect(push).toHaveBeenCalledWith("/app/orders/ord_1");
    expect(result.current.isChoosing).toBe(true);
  });

  it("sends one request for a double click", async () => {
    const { result } = renderHook(() => useChooseProposal());
    await act(async () => {
      await Promise.all([result.current.choose("app_1"), result.current.choose("app_1")]);
    });
    expect(chooseApplication).toHaveBeenCalledTimes(1);
  });

  it("keeps the key when retrying, and changes it for another proposal", async () => {
    chooseApplication.mockRejectedValue(apiError());
    const { result } = renderHook(() => useChooseProposal());
    await act(() => result.current.choose("app_1"));
    await act(() => result.current.choose("app_1"));
    await act(() => result.current.choose("app_2"));
    const [first, retry, other] = keys();
    expect(retry).toBe(first);
    expect(other).not.toBe(first);
  });

  it.each([
    [409, "OFFER_NOT_OPEN", "This job already has a chosen proposal.", true],
    [409, "INVALID_STATE", "This proposal is no longer available.", true],
    [403, "FORBIDDEN", "Only the client who posted this job can choose a proposal.", false],
    [500, undefined, "We couldn't choose this proposal. Try again.", false],
  ])("explains a %s %s", async (status, code, message, stale) => {
    chooseApplication.mockRejectedValue(apiError(status, code));
    const onStale = vi.fn();
    const { result } = renderHook(() => useChooseProposal(onStale));
    await act(() => result.current.choose("app_1"));
    expect(result.current.error).toBe(message);
    expect(result.current.isChoosing).toBe(false);
    expect(onStale).toHaveBeenCalledTimes(stale ? 1 : 0);
    expect(push).not.toHaveBeenCalled();

    act(() => result.current.reset());
    expect(result.current.error).toBeNull();
  });
});
