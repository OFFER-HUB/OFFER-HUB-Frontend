import { expect, test, type Locator, type Page } from "@playwright/test";
import { BUYER_USER, json, seedSignedInSession } from "./fixtures";

/** The job form: posting a job with its scope on a phone, the budget minimum, and the lock once a proposal is chosen. */

const JOB_ID = "off_e2e_job";
const TITLE = "Logo and brand kit for a coffee shop";
const DESCRIPTION = "We open a specialty coffee shop in January and need a logo for the shop front, the cups and the menu.";

const JOB = {
  id: JOB_ID,
  userId: BUYER_USER.id,
  title: TITLE,
  description: DESCRIPTION,
  category: "DESIGN",
  budget: "620.00",
  deadline: "2099-01-15T23:59:59.000Z",
  deliverables: ["Primary logo"],
  acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
  revisionsIncluded: 2,
  deliveryDays: 14,
  attachments: [],
  status: "ACTIVE",
  applicantsCount: 0,
  createdAt: "2026-01-05T00:00:00.000Z",
  updatedAt: "2026-01-05T00:00:00.000Z",
};

/** Answers the API with one job. Returns the bodies sent to create it. */
async function mockJobsApi(page: Page, overrides: Partial<typeof JOB> = {}): Promise<unknown[]> {
  const created: unknown[] = [];
  const job = { ...JOB, ...overrides };
  await page.route("**/api/v1/**", (route) => json(route, {}));
  await page.route("**/api/v1/offers", (route) => {
    if (route.request().method() !== "POST") return json(route, []);
    created.push(route.request().postDataJSON());
    return json(route, job, 201);
  });
  await page.route(`**/api/v1/offers/${JOB_ID}`, (route) => json(route, job));
  await page.route("**/api/v1/**/applications**", (route) => json(route, []));
  return created;
}

const publish = (page: Page): Locator => page.getByRole("button", { name: "Publish job" });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cookie-consent",
      JSON.stringify({ version: "1.0", necessary: true, analytics: false, marketing: false, timestamp: "2026-01-01T00:00:00.000Z" })
    )
  );
  await seedSignedInSession(page);
});

test("posts a job with its scope on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const created = await mockJobsApi(page);
  await page.goto("/app/client/offers/new");

  await page.getByLabel("Job title").fill(TITLE);
  await page.getByLabel("Category").selectOption("DESIGN");
  await page.getByLabel("Description").fill(DESCRIPTION);

  await page.getByLabel("Deliverable 1", { exact: true }).fill("Primary logo");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Deliverable 2", { exact: true })).toBeFocused();
  await page.keyboard.type("Brand guide PDF");
  await page.getByRole("button", { name: "Move deliverable 2 up" }).click();
  await page.getByRole("button", { name: "Logo in SVG, PNG and PDF" }).click();

  await page.getByLabel("Budget (USDC)").fill("620");
  await expect(page.getByText("You'll have 7 days to review each delivery")).toBeVisible();
  await page.getByRole("button", { name: /^Deadline/ }).click();
  // The calendar always shows six weeks, so its last day is in the future
  await page.getByRole("button", { name: /^\d{1,2}$/ }).last().click();
  await page.getByRole("button", { name: "One round more" }).click();

  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  await page.getByRole("button", { name: "Preview job card" }).click();
  await expect(page.getByRole("dialog").getByText(TITLE)).toBeVisible();
  await page.keyboard.press("Escape");

  await publish(page).click();
  await expect(page).toHaveURL(new RegExp(`/app/client/offers/${JOB_ID}$`));
  expect(created).toHaveLength(1);
  expect(created[0]).toMatchObject({
    title: TITLE,
    category: "DESIGN",
    budget: "620.00",
    deliverables: ["Brand guide PDF", "Primary logo"],
    acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
    revisionsIncluded: 3,
  });
});

test("an incomplete form shows what is missing and sends nothing", async ({ page }) => {
  const created = await mockJobsApi(page);
  await page.goto("/app/client/offers/new");
  await expect(publish(page)).toHaveAttribute("aria-disabled", "true");
  await publish(page).press("Enter");
  await expect(page.getByText("Title must be at least 10 characters.")).toBeVisible();
  await expect(page.getByText("Each criterion needs 3 to 200 characters.")).toBeVisible();
  await expect(page.getByLabel("Job title")).toBeFocused();
  expect(created).toHaveLength(0);
});

/** $10.56 is the least that still leaves the freelancer BlindPay's $10 payout minimum after fees. */
test("the budget has a minimum of $10.56 and no maximum", async ({ page }) => {
  await mockJobsApi(page);
  await page.goto("/app/client/offers/new");
  const budget = page.getByLabel("Budget (USDC)");
  const error = page.getByText("Budget must be at least $10.56 USDC.");

  await budget.fill("10");
  await budget.blur();
  await expect(error).toBeVisible();
  for (const amount of ["10.56", "25000000"]) {
    await budget.fill(amount);
    await budget.blur();
    await expect(error).toBeHidden();
  }
});

test("the scope is locked once a proposal is chosen", async ({ page }) => {
  await mockJobsApi(page, { status: "HIRING" });
  await page.goto(`/app/client/offers/${JOB_ID}/edit`);
  await expect(page.getByText("This job's scope is locked because you've chosen a proposal.")).toBeVisible();
  await expect(page.getByLabel("Job title")).toBeDisabled();
  await expect(page.getByLabel("Deliverable 1", { exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
});
