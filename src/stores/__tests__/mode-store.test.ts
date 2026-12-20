import { expect, it } from "vitest";
import { getNavigationItems } from "@/stores/mode-store";

const labels = (mode: "client" | "freelancer", count: number) =>
  getNavigationItems(mode).slice(0, count).map((item) => item.label);

it("lists the plan's entries first, in order, for each mode", () => {
  expect(labels("client", 8)).toEqual([
    "Post a job", "Home", "Find talent", "Orders", "My jobs", "Messages", "Wallet", "Profile",
  ]);
  expect(labels("freelancer", 9)).toEqual([
    "New service", "Home", "Find work", "Orders", "My services", "Proposals", "Messages", "Wallet", "Profile",
  ]);
});

it("has exactly one primary action per mode", () => {
  for (const mode of ["client", "freelancer"] as const) {
    expect(getNavigationItems(mode).filter((item) => item.primary)).toHaveLength(1);
  }
});
