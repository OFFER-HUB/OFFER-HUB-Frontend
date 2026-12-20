import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "../Card";

describe("Card", () => {
  it.each([
    ["raised", ["bg-surface", "shadow-raised"]],
    ["small", ["bg-surface", "shadow-small"]],
    ["inset", ["bg-background", "shadow-inset"]],
  ] as const)("%s uses its tokens", (elevation, tokens) => {
    render(<Card elevation={elevation}>Body</Card>);
    expect(screen.getByText("Body")).toHaveClass(...tokens);
  });

  it.each([
    ["neumorphic", "raised"],
    ["neumorphic-inset", "inset"],
  ] as const)("maps the old %s variant to %s", (variant, elevation) => {
    render(
      <>
        <Card variant={variant}>Old</Card>
        <Card elevation={elevation}>Current</Card>
      </>
    );
    expect(screen.getByText("Old").className).toBe(screen.getByText("Current").className);
  });

  it("an interactive row takes focus and shows a ring", () => {
    render(
      <Card as="li" interactive tabIndex={0}>
        Row
      </Card>
    );
    const row = screen.getByRole("listitem");
    row.focus();
    expect(row).toHaveFocus();
    expect(row).toHaveClass("focus-visible:ring-2");
  });
});
