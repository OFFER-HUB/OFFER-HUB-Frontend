import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, ButtonLink } from "../Button";

describe("Button", () => {
  it.each([
    ["primary", "bg-primary"],
    ["secondary", "bg-surface"],
    ["danger", "bg-danger"],
  ] as const)("%s is raised and uses its token", (variant, token) => {
    render(<Button variant={variant}>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass(token, "shadow-small", "active:shadow-inset");
  });

  it("tertiary has no surface or shadow", () => {
    render(<Button variant="tertiary">Go</Button>);
    const { className } = screen.getByRole("button");
    expect(className).not.toMatch(/(^|\s)(bg-|shadow-)/);
  });

  it.each([
    ["ghost", "tertiary"],
    ["outline", "secondary"],
  ] as const)("maps the old %s variant to %s", (old, current) => {
    render(
      <>
        <Button variant={old}>Old</Button>
        <Button variant={current}>Current</Button>
      </>
    );
    expect(screen.getByRole("button", { name: "Old" }).className).toBe(
      screen.getByRole("button", { name: "Current" }).className
    );
  });

  it("while loading it is disabled, busy, and keeps its label but not its left icon", () => {
    render(
      <Button loading iconLeft={<svg data-testid="icon" />}>
        Save
      </Button>
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveTextContent("Save");
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
  });

  it("lets a class passed in replace the variant's own", () => {
    render(<Button variant="secondary" className="text-danger shadow-raised">Go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("text-danger", "shadow-raised");
    expect(button).not.toHaveClass("text-primary");
    expect(button).not.toHaveClass("shadow-small");
  });

  it("ButtonLink is a link with the same look", () => {
    render(
      <>
        <ButtonLink href="/app/orders" variant="secondary">Orders</ButtonLink>
        <Button variant="secondary">Orders</Button>
      </>
    );
    const link = screen.getByRole("link", { name: "Orders" });
    expect(link).toHaveAttribute("href", "/app/orders");
    expect(link.className).toBe(screen.getByRole("button").className);
  });
});
