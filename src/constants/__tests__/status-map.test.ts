import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELIVERY_STATUS,
  getStatusEntry,
  getStatusHelper,
  JOB_STATUS,
  ORDER_STATUS,
  PROPOSAL_STATUS,
  REQUEST_STATUS,
  toDisplayStatus,
  type StatusEntry,
  type StatusKind,
} from "@/constants/status-map";

/** The API enums (packages/database/prisma/schema.prisma), plus the values older payloads carry. */
const CASES: [StatusKind, string, Record<string, StatusEntry>, string[]][] = [
  ["order", "## 3. Orders", ORDER_STATUS, [
    "ORDER_CREATED", "FUNDS_RESERVED", "ESCROW_CREATING", "ESCROW_FUNDING", "ESCROW_FUNDED",
    "IN_PROGRESS", "DELIVERED", "REVISION_REQUESTED", "RELEASE_REQUESTED", "RELEASED",
    "REFUND_REQUESTED", "REFUNDED", "DISPUTED", "COMPLETED", "CANCELLED", "EXPIRED", "CLOSED",
    "LATE", "READY_TO_CLAIM",
  ]],
  ["job", "## 4. Jobs", JOB_STATUS, [
    "ACTIVE", "PENDING", "HIRING", "FILLED", "CLOSED", "COMPLETED", "EXPIRED",
  ]],
  ["proposal", "## 5. Proposals", PROPOSAL_STATUS, [
    "PENDING", "SHORTLISTED", "CHOSEN", "ON_HOLD", "HIRED", "ACCEPTED", "REJECTED", "WITHDRAWN",
  ]],
  ["request", "## 6. Service requests", REQUEST_STATUS, [
    "REQUESTED", "ACCEPTED", "DECLINED", "CANCELLED", "EXPIRED",
  ]],
  ["delivery", "## 7. Deliveries", DELIVERY_STATUS, [
    "SUBMITTED", "APPROVED", "CHANGES_REQUESTED", "DISPUTED", "AUTO_APPROVED",
  ]],
];

const doc = readFileSync(path.resolve(process.cwd(), "docs/ui-states.md"), "utf8");

/** API value → [label, tone, client helper, freelancer helper], read from one table of the doc. */
function readTable(heading: string): Record<string, string[]> {
  const section = doc.split(`\n${heading}\n`)[1].split("\n## ")[0];
  const table: Record<string, string[]> = {};
  for (const line of section.split("\n").filter((row) => row.startsWith("| `"))) {
    const [values, ...rest] = line.split("|").slice(1, -1).map((cell) => cell.trim());
    for (const [, value] of values.matchAll(/`([A-Z_]+)`/g)) table[value] = rest;
  }
  return table;
}

describe.each(CASES)("%s statuses", (kind, heading, map, values) => {
  it("has a label and both helpers for every value", () => {
    expect(Object.keys(map).sort()).toEqual([...values].sort());
    for (const value of values) {
      const { label, helper } = getStatusEntry(kind, value);
      expect(label).not.toBe("");
      expect(label).not.toBe(value);
      expect(helper.client).not.toBe("");
      expect(helper.freelancer).not.toBe("");
    }
  });

  it("matches docs/ui-states.md", () => {
    const fromMap = Object.fromEntries(
      Object.entries(map).map(([value, { label, tone, helper }]) => [
        value,
        [label, `${tone}`, helper.client, helper.freelancer],
      ])
    );
    expect(readTable(heading)).toEqual(fromMap);
  });
});

describe("getStatusEntry", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows an unknown value as Updating… and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getStatusEntry("order", "FOO")).toMatchObject({ label: "Updating…", tone: "neutral" });
    expect(getStatusEntry("order", "FOO").label).toBe("Updating…");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("does not mistake an object property for a status", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getStatusEntry("job", "constructor").label).toBe("Updating…");
  });

  it("accepts the old lower-case values", () => {
    expect(getStatusEntry("order", "in_progress").label).toBe("In progress");
  });

  it("gives each side its own helper", () => {
    expect(getStatusHelper("order", "DELIVERED", "client")).toMatch(/^Review the delivery/);
    expect(getStatusHelper("order", "DELIVERED", "freelancer")).toMatch(/^Waiting for the client/);
  });
});

describe("toDisplayStatus", () => {
  it("derives late and ready to claim", () => {
    expect(toDisplayStatus({ status: "IN_PROGRESS", late: true })).toBe("LATE");
    expect(toDisplayStatus({ status: "DELIVERED", claimable: true })).toBe("READY_TO_CLAIM");
  });

  it("ignores a flag left over from an earlier status", () => {
    expect(toDisplayStatus({ status: "DISPUTED", late: true, claimable: true })).toBe("DISPUTED");
    expect(toDisplayStatus({ status: "DELIVERED", late: true })).toBe("DELIVERED");
  });

  it("works without the flags", () => {
    expect(toDisplayStatus({ status: "IN_PROGRESS" })).toBe("IN_PROGRESS");
  });
});

it("leaves no second status map in src/", () => {
  const old = /\b(ORDER_STATUS_CONFIG|ORDER_STATUS_LABELS|ORDER_STATUS_COLORS|APPLICATION_STATUS_CONFIG)\b/;
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.tsx?$/.test(file) && !file.endsWith("status-map.test.ts")
  );
  expect(files.filter((file) => old.test(readFileSync(path.join("src", file), "utf8")))).toEqual([]);
});
