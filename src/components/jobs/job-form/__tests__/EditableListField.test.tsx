import { act, fireEvent, render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { EditableListField, type ScopeListValues } from "@/components/jobs/job-form";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";

const EXAMPLES = ["Two color variations"];

function Harness({ initial }: { initial: string[] }): React.JSX.Element {
  const form = useForm<ScopeListValues>({
    defaultValues: { deliverables: [], acceptanceCriteria: initial.map((text) => ({ text })) },
  });
  return (
    <FormProvider {...form}>
      <EditableListField name="acceptanceCriteria" copy={JOB_FORM_COPY.criteria} examples={EXAMPLES} examplesLabel="Use an example" />
    </FormProvider>
  );
}

const inputs = (): HTMLInputElement[] => screen.getAllByRole<HTMLInputElement>("textbox");
const texts = (): string[] => inputs().map((input) => input.value);
const click = async (name: string): Promise<void> => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

describe("EditableListField", () => {
  it("adds a line with Enter and puts the cursor in it", async () => {
    render(<Harness initial={["One", "Two"]} />);
    await act(async () => fireEvent.keyDown(inputs()[0], { key: "Enter" }));
    expect(texts()).toEqual(["One", "", "Two"]);
    expect(inputs()[1]).toHaveFocus();
  });

  it("moves a line, says where it went and keeps focus on it", async () => {
    render(<Harness initial={["One", "Two", "Three", "Four"]} />);
    await click("Move acceptance criterion 4 up");
    expect(texts()).toEqual(["One", "Two", "Four", "Three"]);
    expect(screen.getByRole("button", { name: "Move acceptance criterion 3 up" })).toHaveFocus();
    expect(screen.getByText("Acceptance criterion moved to position 3")).toBeInTheDocument();

    await click("Move acceptance criterion 2 up");
    expect(texts()).toEqual(["Two", "One", "Four", "Three"]);
    expect(inputs()[0]).toHaveFocus();
    expect(screen.getByRole("button", { name: "Move acceptance criterion 1 up" })).toBeDisabled();
  });

  it("removes a line, even the last one", async () => {
    render(<Harness initial={["One", "Two"]} />);
    await click("Remove acceptance criterion 2");
    expect(texts()).toEqual(["One"]);
    expect(inputs()[0]).toHaveFocus();
    await click("Remove acceptance criterion 1");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Add criterion" })).toHaveFocus();
  });

  it("an example fills the empty line first, and can't be used twice", async () => {
    render(<Harness initial={["One", ""]} />);
    await click(EXAMPLES[0]);
    expect(texts()).toEqual(["One", EXAMPLES[0]]);
    expect(screen.getByRole("button", { name: EXAMPLES[0] })).toBeDisabled();
  });

  it("splits several pasted lines, up to ten", async () => {
    render(<Harness initial={["One", ""]} />);
    const pasted = ["- First", "2. Second", "", ...Array.from({ length: 12 }, (_, i) => `More ${i}`)].join("\n");
    await act(async () => fireEvent.paste(inputs()[1], { clipboardData: { getData: () => pasted } }));
    expect(texts()).toHaveLength(10);
    expect(texts().slice(0, 4)).toEqual(["One", "First", "Second", "More 0"]);
    expect(screen.getByRole("button", { name: "Add criterion" })).toBeDisabled();
    expect(screen.getByText("Maximum 10 criteria.")).toBeInTheDocument();
  });
});
