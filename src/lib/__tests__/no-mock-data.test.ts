import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const CODE = `import { addRating } from "@/data/rating.data";\naddRating();\n`;

async function restrictedImports(filePath: string): Promise<number> {
  const [result] = await new ESLint().lintText(CODE, { filePath });
  return result.messages.filter((message) => message.ruleId === "no-restricted-imports").length;
}

describe("no mock data in production code", () => {
  it("lint rejects importing it, except in tests", async () => {
    expect(await restrictedImports("src/app/example.tsx")).toBe(1);
    expect(await restrictedImports("src/lib/__tests__/example.test.ts")).toBe(0);
  }, 20_000);

  it("no page has the old made-up metrics", () => {
    const pages = readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx"));
    const found = pages.filter((file) => /\b98%|\b2 hours\b/.test(readFileSync(join("src/app", file), "utf8")));
    expect(found).toEqual([]);
  });
});
