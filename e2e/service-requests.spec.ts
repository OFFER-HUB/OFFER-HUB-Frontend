import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { BUYER_ID, BUYER_USER, ORDER_ID, SELLER_ID, buildOrder, seedSignedInSession } from "./fixtures";

const SERVICE_ID = "svc_e2e";
const CLIENT = { id: BUYER_ID, username: "mateo", firstName: "Mateo", lastName: "Ruiz" };
const FREELANCER = { id: SELLER_ID, username: "laura", firstName: "Laura", lastName: "Paz" };
const FREELANCER_USER = { ...BUYER_USER, id: SELLER_ID, email: "laura@e2e.test", username: "laura", type: "SELLER" as const };
const SERVICE = {
  id: SERVICE_ID,
  userId: SELLER_ID,
  title: "Landing page for a small shop",
  description: "One page with three sections.",
  category: "DESIGN",
  price: "280.00",
  deliveryDays: 5,
  status: "ACTIVE",
  totalOrders: 0,
  averageRating: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  user: FREELANCER,
};
const TEXT = "A landing page for our cafe, with three sections.";

/** The API both people talk to: one request that moves from REQUESTED to ACCEPTED. */
function createApi() {
  let request: Record<string, unknown> | null = null;
  const keys: (string | undefined)[] = [];

  async function serve(page: Page): Promise<void> {
    const on = (path: string, answer: (body: Record<string, unknown> | null) => unknown) =>
      page.route(`**/api/v1${path}`, (route) => {
        const key = route.request().headers()["idempotency-key"];
        if (route.request().method() === "POST") keys.push(key);
        const body = route.request().postData() ? route.request().postDataJSON() : null;
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: answer(body) }) });
      });

    await on("/**", () => ({}));
    await on("/services", () => [SERVICE]);
    await on(`/services/marketplace/services/${SERVICE_ID}`, () => SERVICE);
    await on(`/services/${SERVICE_ID}/requests`, (body) => {
      request = {
        id: "srq_e2e",
        serviceId: SERVICE_ID,
        clientId: BUYER_ID,
        requirements: body?.requirements,
        proposedDeadline: null,
        priceAtRequest: "280.00",
        status: "REQUESTED",
        expiresAt: new Date(Date.now() + 48 * 3_600_000).toISOString(),
        acceptedDeliveryDate: null,
        declineReason: null,
        orderId: null,
        createdAt: new Date().toISOString(),
        service: SERVICE,
        client: CLIENT,
      };
      return request;
    });
    await on("/service-requests?*", () => ({ data: request ? [request] : [], hasMore: false }));
    await on("/service-requests/srq_e2e", () => request);
    await on("/service-requests/srq_e2e/accept", () => {
      request = { ...request, status: "ACCEPTED", orderId: ORDER_ID };
      return { request, order: { id: ORDER_ID, status: "ORDER_CREATED" } };
    });
    await on(`/orders/${ORDER_ID}`, () =>
      buildOrder({ status: "ORDER_CREATED", source: "SERVICE", amount: "280.00", metadata: {}, buyer: CLIENT, seller: FREELANCER })
    );
  }
  return { serve, keys };
}

test("a client requests a service, the freelancer accepts, and both see the order awaiting payment", async ({ browser }) => {
  const api = createApi();
  const client = await (await browser.newContext()).newPage();
  await seedSignedInSession(client);
  await api.serve(client);
  const freelancer = await (await browser.newContext()).newPage();
  await seedSignedInSession(freelancer, { user: FREELANCER_USER });
  await api.serve(freelancer);

  await client.goto(`/marketplace/services/${SERVICE_ID}`);
  await client.getByRole("button", { name: "Request this service" }).click();
  const form = client.getByRole("dialog", { name: "Request this service" });
  await form.getByLabel("What do you need?").fill(TEXT);
  await form.getByRole("button", { name: "Send request" }).click();
  const sent = client.getByRole("dialog", { name: "Request sent" });
  await expect(sent).toContainText("Laura Paz has 48h to accept. You won't be charged until they accept.");
  await sent.getByRole("link", { name: "View request" }).click();
  await expect(client.getByRole("heading", { name: "Waiting for Laura Paz" })).toBeVisible();

  await freelancer.goto("/app/freelancer/services?tab=requests");
  const card = freelancer.getByRole("article", { name: /Mateo Ruiz/ });
  await expect(card).toContainText(TEXT);
  await card.getByRole("button", { name: "Accept" }).click();
  await freelancer.getByRole("button", { name: "Accept request" }).click();
  await expect(freelancer).toHaveURL(`/app/orders/${ORDER_ID}`);
  await expect(freelancer.getByText("Awaiting payment").first()).toBeVisible();

  await client.reload();
  await expect(client.getByRole("heading", { name: "Laura Paz accepted" })).toBeVisible();
  await client.getByRole("link", { name: "Go to order" }).click();
  await expect(client.getByText("Awaiting payment").first()).toBeVisible();

  expect(api.keys).toHaveLength(2);
  expect(api.keys.every(Boolean)).toBe(true);
});

test("the owner of a service manages it instead of requesting it", async ({ page }) => {
  await seedSignedInSession(page, { user: FREELANCER_USER });
  await createApi().serve(page);
  await page.goto(`/marketplace/services/${SERVICE_ID}`);
  await expect(page.getByRole("link", { name: "Manage service" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Request this service" })).toHaveCount(0);
});
