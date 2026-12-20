import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JobForm } from "@/components/jobs/job-form";
import type { Offer } from "@/lib/api/offers";
import { dayFromNow, endOfDayIso } from "@/lib/calendar-day";

const api = vi.hoisted(() => ({
  createOffer: vi.fn(),
  updateOffer: vi.fn(),
  uploadAttachment: vi.fn(),
  deleteAttachment: vi.fn(),
}));
vi.mock("@/lib/api/offers", () => api);
vi.mock("@/hooks/use-fee-quote", () => ({ useFeeQuote: () => null }));
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ token: "tok", user: { id: "usr_1", username: "mateo", firstName: "Mateo", lastName: "Ruiz" } }),
}));

const OFFER = {
  id: "off_1",
  userId: "usr_1",
  title: "Logo for a coffee shop",
  description: "We open in January and need a logo for the shop, the cups and the menu.",
  category: "DESIGN",
  budget: "300.00",
  deadline: endOfDayIso(dayFromNow(10)),
  status: "ACTIVE",
  deliverables: ["Primary logo"],
  acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
  revisionsIncluded: 2,
  deliveryDays: 10,
  attachments: [{ id: "att_1", offerId: "off_1", filename: "brief.pdf", mimeType: "application/pdf", size: 2048, url: "/brief.pdf", createdAt: "" }],
} as unknown as Offer;

const onSaved = vi.fn();
const type = (label: string | RegExp, value: string): boolean => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const button = (name: string): HTMLElement => screen.getByRole("button", { name });
const press = async (name: string): Promise<void> => act(async () => void fireEvent.click(button(name)));

beforeEach(() => {
  vi.clearAllMocks();
  api.createOffer.mockResolvedValue({ ...OFFER, id: "off_new" });
  api.updateOffer.mockResolvedValue(OFFER);
});

describe("posting a job", () => {
  async function fill(): Promise<void> {
    type("Job title", "Logo and brand kit");
    type("Category", "DESIGN");
    type("Description", "x".repeat(50));
    type("Deliverable 1", "Primary logo");
    await press("Two color variations");
    type(/^Budget/, "620.5");
    await press("Deadline: Select a date");
    // Next month always has a 15th, at least a day away
    const calendar = button("Today").closest("div.absolute") as HTMLElement;
    await act(async () => fireEvent.click(within(calendar).getAllByRole("button")[1]));
    await act(async () => fireEvent.click(within(calendar).getByRole("button", { name: "15" })));
  }

  it("shows what is missing instead of sending, and goes to the first field", async () => {
    render(<JobForm mode="create" cancelHref="/" onSaved={onSaved} />);
    expect(button("Publish job")).toHaveAttribute("aria-disabled", "true");
    await press("Publish job");
    for (const message of [
      "Title must be at least 10 characters.",
      "Choose a category.",
      "Each criterion needs 3 to 200 characters.",
      "Budget must be at least $10.56 USDC.",
      "Choose a date in the future.",
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(screen.getByLabelText("Job title")).toHaveFocus();
    expect(api.createOffer).not.toHaveBeenCalled();
  });

  it("shows an error when leaving a field, not before", async () => {
    render(<JobForm mode="create" cancelHref="/" onSaved={onSaved} />);
    type("Job title", "Logo");
    expect(screen.queryByText("Title must be at least 10 characters.")).toBeNull();
    fireEvent.blur(screen.getByLabelText("Job title"));
    expect(await screen.findByText("Title must be at least 10 characters.")).toBeInTheDocument();
  });

  it("publishes the job with its scope and files", async () => {
    api.uploadAttachment.mockRejectedValueOnce(new Error("too slow"));
    render(<JobForm mode="create" cancelHref="/" onSaved={onSaved} />);
    await fill();
    expect(screen.getByText("7 days")).toBeInTheDocument();
    const file = new File(["x"], "brief.pdf", { type: "application/pdf" });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    await act(async () => fireEvent.change(input as HTMLInputElement, { target: { files: [file] } }));

    await waitFor(() => expect(button("Publish job")).not.toHaveAttribute("aria-disabled"));
    await press("Publish job");
    const [token, payload] = api.createOffer.mock.calls[0];
    expect(token).toBe("tok");
    expect(payload).toMatchObject({
      title: "Logo and brand kit",
      category: "DESIGN",
      budget: "620.50",
      deliverables: ["Primary logo"],
      acceptanceCriteria: [{ text: "Two color variations" }],
      revisionsIncluded: 2,
    });
    expect(payload).not.toHaveProperty("reviewDays");
    expect(api.uploadAttachment).toHaveBeenCalledWith("tok", "off_new", file);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: "off_new" }), 1);
  });
});

describe("editing a job", () => {
  it("starts with the job, saves it and deletes a removed file only then", async () => {
    render(<JobForm mode="edit" offer={OFFER} cancelHref="/" onSaved={onSaved} />);
    expect(screen.getByLabelText("Acceptance criterion 1")).toHaveValue("Logo in SVG, PNG and PDF");
    await press("Remove brief.pdf");
    expect(api.deleteAttachment).not.toHaveBeenCalled();

    type("Job title", "Logo for a small coffee shop");
    await press("Save changes");
    expect(api.updateOffer).toHaveBeenCalledWith("tok", "off_1", expect.objectContaining({ title: "Logo for a small coffee shop" }));
    expect(api.deleteAttachment).toHaveBeenCalledWith("tok", "att_1");
    expect(onSaved).toHaveBeenCalledWith(OFFER, 0);
  });

  it("puts what the API refused next to its field", async () => {
    api.updateOffer.mockRejectedValue(
      Object.assign(new Error("Validation failed"), { status: 400, fields: { "acceptanceCriteria.0.text": "Too vague" } })
    );
    render(<JobForm mode="edit" offer={OFFER} cancelHref="/" onSaved={onSaved} />);
    await press("Save changes");
    expect(await screen.findByText("Too vague")).toBeInTheDocument();
    expect(screen.getByText("We couldn't save your job. Check the highlighted fields.")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("is read-only once a proposal was chosen", () => {
    render(<JobForm mode="edit" offer={{ ...OFFER, status: "HIRING" }} orderId="ord_1" cancelHref="/" onSaved={onSaved} />);
    expect(screen.getByText(/scope is locked/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the order" })).toHaveAttribute("href", "/app/orders/ord_1");
    expect(screen.getByLabelText("Job title")).toBeDisabled();
    expect(button("Remove brief.pdf")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });
});

it("the preview shows the title, the budget and the scope", () => {
  render(<JobForm mode="edit" offer={{ ...OFFER, acceptanceCriteria: [{ text: "One thing" }, { text: "Another" }] }} cancelHref="/" onSaved={onSaved} />);
  const preview = within(screen.getByRole("complementary", { name: "How your job will look" }));
  expect(preview.getByText("Logo for a coffee shop")).toBeInTheDocument();
  expect(preview.getByText("$300.00")).toBeInTheDocument();
  expect(preview.getByText("1 deliverable · 2 acceptance criteria · 2 revision rounds · 5 days to review")).toBeInTheDocument();
});
