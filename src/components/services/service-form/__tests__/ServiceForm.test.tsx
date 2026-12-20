import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceForm } from "@/components/services/service-form";
import type { Service } from "@/types/service.types";

const api = vi.hoisted(() => ({ createService: vi.fn(), updateService: vi.fn() }));
vi.mock("@/lib/api/services", () => api);
vi.mock("@/hooks/use-fee-quote", () => ({ useFeeQuote: () => null }));
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ token: "tok", user: { id: "usr_1", username: "ana", firstName: "Ana", lastName: "Mora" } }),
}));

const SERVICE: Service = {
  id: "srv_1",
  userId: "usr_1",
  title: "Landing page in Next.js",
  description: "A one-page landing site built with Next.js and Tailwind.",
  category: "WEB_DEVELOPMENT",
  price: "280.00",
  deliveryDays: 5,
  deliverables: ["Responsive landing page"],
  formats: ["SVG", "PDF"],
  acceptanceCriteria: [{ text: "Works on mobile 390px" }],
  revisionsIncluded: 1,
  status: "ACTIVE",
  totalOrders: 0,
  averageRating: null,
  createdAt: "",
  updatedAt: "",
};

const onSaved = vi.fn();
const type = (label: string, value: string): void =>
  void fireEvent.change(screen.getByLabelText(label), { target: { value } });
const button = (name: string): HTMLElement => screen.getByRole("button", { name });
const press = async (name: string): Promise<void> => act(async () => void fireEvent.click(button(name)));

beforeEach(() => {
  vi.clearAllMocks();
  api.createService.mockResolvedValue({ ...SERVICE, id: "srv_new" });
  api.updateService.mockResolvedValue(SERVICE);
});

describe("creating a service", () => {
  it("shows what is missing instead of sending, and says that the scope is copied to orders", async () => {
    render(<ServiceForm mode="create" cancelHref="/" onSaved={onSaved} />);
    expect(screen.getByText("This scope is copied to each order and can't change after the client pays.")).toBeInTheDocument();
    expect(button("Publish service")).toHaveAttribute("aria-disabled", "true");
    await press("Publish service");
    expect(screen.getByText("Delivery time must be between 1 and 365 days.")).toBeInTheDocument();
    expect(screen.getByText("Price must be at least $10.56 USDC.")).toBeInTheDocument();
    expect(screen.getByLabelText("Service title")).toHaveFocus();
    expect(api.createService).not.toHaveBeenCalled();
  });

  it("publishes the package, with 7 days to review above 500 USDC", async () => {
    render(<ServiceForm mode="create" cancelHref="/" onSaved={onSaved} />);
    type("Service title", "Landing page in Next.js");
    type("Category", "WEB_DEVELOPMENT");
    type("Description", "x".repeat(50));
    type("Included item 1", "Responsive landing page");
    await press("Works on mobile 390px");
    type("File formats you deliver", "SVG");
    await press("Add format");
    type("Delivery time", "5");
    type("Price (USDC)", "500");
    expect(screen.getByText("5 days")).toBeInTheDocument();
    type("Price (USDC)", "500.01");
    expect(screen.getByText("7 days")).toBeInTheDocument();

    await waitFor(() => expect(button("Publish service")).not.toHaveAttribute("aria-disabled"));
    await press("Publish service");
    expect(api.createService).toHaveBeenCalledWith(
      "tok",
      expect.objectContaining({
        price: "500.01",
        deliveryDays: 5,
        deliverables: ["Responsive landing page"],
        formats: ["SVG"],
        acceptanceCriteria: [{ text: "Works on mobile 390px" }],
        revisionsIncluded: 2,
      })
    );
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: "srv_new" }));
  });
});

describe("editing a service", () => {
  it("starts with the service and saves it", async () => {
    render(<ServiceForm mode="edit" service={SERVICE} cancelHref="/" onSaved={onSaved} />);
    expect(button("Remove SVG")).toBeInTheDocument();
    expect(screen.queryByLabelText("Included item 2")).toBeNull();
    expect(screen.queryByText(/Changes apply to new requests only/)).toBeNull();
    type("Delivery time", "8");
    await press("Save changes");
    expect(api.updateService).toHaveBeenCalledWith(
      "tok",
      "srv_1",
      expect.objectContaining({ deliveryDays: 8, deliverables: SERVICE.deliverables, revisionsIncluded: 1 })
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it("says that existing orders keep their scope", () => {
    render(<ServiceForm mode="edit" service={SERVICE} hasOrders cancelHref="/" onSaved={onSaved} />);
    expect(
      screen.getByText("Changes apply to new requests only. Orders already created keep their scope.")
    ).toBeInTheDocument();
  });

  it("puts what the API refused next to its field", async () => {
    api.updateService.mockRejectedValue(Object.assign(new Error("Validation failed"), { fields: { price: "Too low" } }));
    render(<ServiceForm mode="edit" service={SERVICE} cancelHref="/" onSaved={onSaved} />);
    await press("Save changes");
    expect(await screen.findByText("Too low")).toBeInTheDocument();
    expect(screen.getByText("We couldn't save your service. Check the highlighted fields.")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });
});

it("the preview shows the title, the price and the scope", () => {
  render(<ServiceForm mode="edit" service={SERVICE} cancelHref="/" onSaved={onSaved} />);
  const preview = within(screen.getByRole("complementary", { name: "How your service will look" }));
  expect(preview.getByText("Landing page in Next.js")).toBeInTheDocument();
  expect(preview.getByText("$280.00")).toBeInTheDocument();
  expect(preview.getByText("1 deliverable · 1 acceptance criterion · 1 revision round · 5 days to review")).toBeInTheDocument();
});
