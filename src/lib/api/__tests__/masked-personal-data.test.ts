import { afterEach, describe, expect, it, vi } from "vitest";
import { displayAccountNumber } from "@/lib/api/bank-accounts";
import { getMyKyc } from "@/lib/api/kyc";

describe("displayAccountNumber", () => {
  it("shows the API's masked value as is", () => {
    expect(displayAccountNumber({ accountNumberMasked: "••4821" })).toBe("••4821");
  });

  it("masks a full number from an older API", () => {
    expect(displayAccountNumber({ accountNumber: "032180000118359719" })).toBe("••9719");
  });

  it("shows nothing of a short or missing number", () => {
    expect(displayAccountNumber({ accountNumber: "1234" })).toBe("••••");
    expect(displayAccountNumber({})).toBe("••••");
  });
});

describe("getMyKyc", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (data: unknown) =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) }));
  const profile = { id: "kyc_1", country: "MX", taxIdMasked: "MAML•••••••X1", blindpayTosId: "tos_1" };

  it("returns the profile wrapped with the review status", async () => {
    answer({ status: "VERIFIED", rawStatus: "approved", warnings: [], profile });
    await expect(getMyKyc("t")).resolves.toEqual(profile);
  });

  it("returns null when nothing was submitted yet", async () => {
    answer({ status: "NOT_STARTED", rawStatus: null, warnings: [], profile: null });
    await expect(getMyKyc("t")).resolves.toBeNull();
  });

  it("still reads a bare profile from an older API", async () => {
    answer(profile);
    await expect(getMyKyc("t")).resolves.toEqual(profile);
  });
});
