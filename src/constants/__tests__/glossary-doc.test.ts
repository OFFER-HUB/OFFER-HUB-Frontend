import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  JOB_STATUS,
  ORDER_STATUS,
  PROPOSAL_STATUS,
  REQUEST_STATUS,
  type StatusEntry,
} from "@/constants/status-map";

const FILE = path.resolve(process.cwd(), "docs/standards/glossary.md");
const glossary = readFileSync(FILE, "utf8");

describe("docs/standards/glossary.md", () => {
  it("has one JSON block with the forbidden words the copy lint reads", () => {
    const blocks = [...glossary.matchAll(/```json\n([\s\S]*?)```/g)];
    expect(blocks).toHaveLength(1);

    const words: unknown = JSON.parse(blocks[0][1]);
    expect(words).toEqual(expect.arrayContaining([{ word: "Buyer", use: "Client", except: [] }]));
    for (const entry of words as unknown[]) {
      expect(entry).toEqual({
        word: expect.any(String),
        use: expect.any(String),
        except: expect.any(Array),
      });
    }
  });

  it.each<[string, Record<string, StatusEntry>]>([
    ["Order", ORDER_STATUS],
    ["Job", JOB_STATUS],
    ["Proposal", PROPOSAL_STATUS],
    ["Request", REQUEST_STATUS],
  ])("uses the labels of the status map in %s", (heading, map) => {
    const section = glossary.split(`\n### ${heading}\n`)[1].split("\n### ")[0];
    const rows = section.split("\n").filter((line) => line.startsWith("| `"));

    for (const [status, { label }] of Object.entries(map)) {
      if (status === "LATE" || status === "READY_TO_CLAIM") continue; // derived, not API values
      const row = rows.find((line) => line.split("|")[1].includes(`\`${status}\``));
      expect(row?.split("|")[2].trim(), status).toBe(label);
    }
  });

  it("links only to files that exist", () => {
    const links = [...glossary.matchAll(/\]\((\.\.?\/[^)#]+)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((link) => !existsSync(path.resolve(path.dirname(FILE), link)))).toEqual([]);
  });
});
