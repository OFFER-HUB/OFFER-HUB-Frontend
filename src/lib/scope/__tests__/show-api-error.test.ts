import { renderHook } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import type { FormApiError } from "@/lib/api/form-error";
import { showApiError } from "@/lib/scope/show-api-error";

const refusal = (code: string, message: string, fields?: Record<string, string>): FormApiError =>
  Object.assign(new Error(message), { status: 400, code, fields });

function setup() {
  return renderHook(() => useForm({ defaultValues: { price: "1200", payInMilestones: true, milestones: [] as unknown[] } })).result
    .current;
}

describe("showApiError with the milestone codes", () => {
  it.each(["MILESTONE_AMOUNT_MISMATCH", "MILESTONES_REQUIRE_MIN_TOTAL", "MILESTONE_COUNT_INVALID", "MILESTONE_BELOW_MINIMUM", "CRITERIA_UNASSIGNED"])(
    "puts %s on the milestones section",
    (code) => {
      const form = setup();
      expect(showApiError(form, refusal(code, "Milestone amounts add up to 1100.00, not 1200.00"))).toBe("Check the highlighted fields.");
      expect(form.getFieldState("milestones").error?.message).toBe("Milestone amounts add up to 1100.00, not 1200.00");
    }
  );

  it("keeps any other code in the banner", () => {
    const form = setup();
    expect(showApiError(form, refusal("FORBIDDEN", "Not yours"))).toBe("Not yours");
    expect(form.getFieldState("milestones").error).toBeUndefined();
  });
});
