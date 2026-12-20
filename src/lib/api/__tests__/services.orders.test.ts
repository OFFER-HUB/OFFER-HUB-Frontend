import { afterEach, describe, expect, it, vi } from "vitest";
import { getServiceOrders } from "@/lib/api/services";

describe("getServiceOrders", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("maps the plain orders the API sends", async () => {
    const order = {
      id: "ord_1", buyerId: "usr_1", sellerId: "usr_2", amount: "300.00", status: "IN_PROGRESS", late: true,
      createdAt: "2026-12-01T12:00:00.000Z", buyer: { id: "usr_1", username: "ana", firstName: "Ana", lastName: "López" },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [order, { ...order, buyer: undefined }] }))));

    const [first, second] = await getServiceOrders("tok", "svc_1");
    expect(first).toEqual({
      id: "ord_1", clientId: "usr_1", clientName: "Ana López", status: "IN_PROGRESS", late: true, claimable: undefined,
      price: "300.00", orderedAt: "2026-12-01T12:00:00.000Z",
    });
    expect(second.clientName).toBe("Client");
  });
});
