import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActionBanner, AsideCard, WorkspaceHeader, WorkspaceLayout } from "@/components/workspace";

function isBefore(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("WorkspaceLayout", () => {
  it("renders every slot in the mobile order", () => {
    render(
      <WorkspaceLayout
        header={<p>header</p>}
        actionBanner={<p>banner</p>}
        asideSummary={<p>summary</p>}
        progress={<p>progress</p>}
        main={<p>main</p>}
        aside={<p>aside</p>}
      />
    );
    const order = ["header", "banner", "summary", "progress", "main", "aside"].map((text) => screen.getByText(text));
    order.slice(1).forEach((element, index) => expect(isBefore(order[index], element)).toBe(true));

    expect(within(screen.getByRole("region", { name: "Order details" })).getByText("main")).toBeInTheDocument();
    expect(within(screen.getByRole("complementary", { name: "Summary" })).getByText("aside")).toBeInTheDocument();
    expect(screen.getByText("summary").parentElement).toHaveClass("workspace:hidden");
  });

  it("gives main the full width without an aside", () => {
    render(<WorkspaceLayout header="header" main="main" />);
    expect(screen.getByRole("region", { name: "Order details" })).toHaveClass("workspace:col-span-12");
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("fills the shell without page scroll in the fullHeight variant", () => {
    const { container } = render(<WorkspaceLayout variant="fullHeight" header="header" main="main" aside="aside" />);
    expect(container.firstChild).toHaveClass("page-full-height");
    expect(screen.getByRole("complementary")).not.toHaveClass("workspace:sticky");
  });
});

describe("ActionBanner", () => {
  it.each([
    ["your-turn", ["ring-primary", "shadow-raised"]],
    ["waiting", ["shadow-inset"]],
    ["danger", ["ring-danger", "shadow-raised"]],
    ["info", ["shadow-raised"]],
  ] as const)("styles the %s variant", (variant, classes) => {
    render(<ActionBanner variant={variant} title="Title" />);
    const banner = screen.getByRole("region", { name: "Title" });
    expect(banner).toHaveClass(...classes);
    if (variant === "waiting" || variant === "info") expect(banner).not.toHaveClass("ring-2");
  });

  it("renders the body, countdown and both actions", () => {
    render(
      <ActionBanner
        variant="your-turn"
        title="Your move: review"
        body="Body"
        countdown="4 days left"
        primary={<button>Approve</button>}
        secondary={<button>Request changes</button>}
      />
    );
    expect(screen.getByText("Body")).toBeInTheDocument();
    expect(screen.getByText("4 days left")).toBeInTheDocument();
    expect(isBefore(screen.getByRole("button", { name: "Approve" }), screen.getByRole("button", { name: "Request changes" }))).toBe(true);
  });
});

describe("WorkspaceHeader", () => {
  it("shows the back link, badge and the full title on hover", () => {
    render(<WorkspaceHeader title="A long title" backHref="/app/orders" backLabel="All orders" badge={<span>In review</span>} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute("title", "A long title");
    expect(screen.getByRole("link", { name: "All orders" })).toHaveAttribute("href", "/app/orders");
    expect(screen.getByText("In review")).toBeInTheDocument();
  });
});

describe("AsideCard", () => {
  it("is named by its title", () => {
    render(<AsideCard title="Payment">content</AsideCard>);
    expect(screen.getByRole("region", { name: "Payment" })).toHaveTextContent("content");
  });
});
