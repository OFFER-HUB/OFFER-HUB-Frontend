import { expect, it } from "vitest";
import { pageTitle } from "@/lib/page-title";

it("puts the mode before the section", () => {
  expect(pageTitle("client", "Orders")).toBe("Hiring · Orders");
  expect(pageTitle("freelancer", "Home")).toBe("Working · Home");
});
