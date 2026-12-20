import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORDER_STATUS_CONFIG } from "@/types/order.types";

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

  it("labels every order status", () => {
    for (const status of Object.keys(ORDER_STATUS_CONFIG)) {
      expect(glossary).toContain(`\`${status}\``);
    }
  });

  it("links only to files that exist", () => {
    const links = [...glossary.matchAll(/\]\((\.\.?\/[^)#]+)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((link) => !existsSync(path.resolve(path.dirname(FILE), link)))).toEqual([]);
  });
});
