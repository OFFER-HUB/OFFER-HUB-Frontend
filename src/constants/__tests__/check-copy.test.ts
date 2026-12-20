import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "check-copy-"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function run(source: string) {
  writeFileSync(path.join(folder, "Card.tsx"), source);
  const { status, stdout } = spawnSync("node", ["scripts/check-copy.mjs", folder], { encoding: "utf8" });
  return { status, findings: stdout.trim().split("\n").filter(Boolean) };
}

it("fails on a forbidden word and gives its line, but allows its exceptions", () => {
  const { status, findings } = run(`export const A = () => (\n  <p>\n    Contact Specialist\n  </p>\n);\nexport const b = "Find talent";\n`);
  expect(status).toBe(1);
  expect(findings).toHaveLength(1);
  expect(findings[0]).toMatch(/Card\.tsx:3 "Specialist"/);
});

it("reports a phrase once, and reads attributes and templates", () => {
  const { findings } = run("export const A = ({ n }: { n: number }) => <img alt=\"Job Offer\" title={`${n} Buyers`} />;\n");
  expect(findings).toHaveLength(2);
});

it("ignores code: types, keys, comparisons, classes, comments and logs", () => {
  const { status, findings } = run(`
type Kind = "Buyer" | "Seller";
// The Buyer pays
export const pick = (kind: Kind) => (kind === "Buyer" ? 1 : 2);
export const map = { "Seller": 1 };
export const A = () => <p className="Offer">ok</p>;
export function log() { console.error("Application failed"); }
`);
  expect(findings).toEqual([]);
  expect(status).toBe(0);
});
