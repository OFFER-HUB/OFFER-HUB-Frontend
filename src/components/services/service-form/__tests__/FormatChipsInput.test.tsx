import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormatChipsInput } from "@/components/services/service-form/FormatChipsInput";

function Harness({ initial = [] }: { initial?: string[] }): React.JSX.Element {
  const [value, setValue] = useState(initial);
  return <FormatChipsInput value={value} onChange={setValue} />;
}

const input = (): HTMLInputElement => screen.getByLabelText("File formats you deliver");
const chips = (): (string | null)[] => screen.queryAllByRole("listitem").map((chip) => chip.textContent);
function enter(text: string): void {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.keyDown(input(), { key: "Enter" });
}

describe("FormatChipsInput", () => {
  it("adds with Enter or a comma, says so, and ignores a repeated one", () => {
    render(<Harness />);
    enter("SVG");
    expect(screen.getByText("SVG added")).toBeInTheDocument();
    expect(input()).toHaveValue("");
    fireEvent.change(input(), { target: { value: "PDF, Figma" } });
    enter("svg");
    expect(chips()).toEqual(["SVG", "PDF", "Figma"]);
  });

  it("removes a chip, says so and returns to the input", () => {
    render(<Harness initial={["SVG", "PDF"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove SVG" }));
    expect(chips()).toEqual(["PDF"]);
    expect(screen.getByText("SVG removed")).toBeInTheDocument();
    expect(input()).toHaveFocus();
  });

  it("keeps a format that is too long in the input, with the reason", () => {
    render(<Harness />);
    enter("x".repeat(21));
    expect(chips()).toEqual([]);
    expect(input()).toHaveValue("x".repeat(21));
    expect(screen.getByText("Formats can have up to 20 characters each.")).toBeInTheDocument();
  });

  it("stops at 10", () => {
    render(<Harness initial={Array.from({ length: 10 }, (_, i) => `F${i}`)} />);
    expect(screen.getByText("Maximum 10 formats.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add format" })).toBeDisabled();
  });
});
