import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatUsdc, splitUsdc } from "@/lib/money";

describe("formatUsdc", () => {
  it.each([
    ["300", "$300.00 USDC"],
    [1250.5, "$1,250.50 USDC"],
    ["1000000", "$1,000,000.00 USDC"],
    ["11.3640000", "$11.36 USDC"],
    ["11.3649999", "$11.36 USDC"],
    ["1.005", "$1.01 USDC"],
    [0, "$0.00 USDC"],
    [-5, "−$5.00 USDC"],
    ["-0.001", "$0.00 USDC"],
  ])("formats %s as %s", (amount, text) => {
    expect(formatUsdc(amount)).toBe(text);
  });

  it("drops the dollar sign in tight spaces", () => {
    expect(formatUsdc(1250.5, { compact: true })).toBe("1,250.50 USDC");
  });

  it("marks money in and out", () => {
    expect(formatUsdc(5, { sign: true })).toBe("+$5.00 USDC");
    expect(formatUsdc(-5, { sign: true })).toBe("−$5.00 USDC");
    expect(formatUsdc(0, { sign: true })).toBe("$0.00 USDC");
    expect(formatUsdc("-5", { sign: true, compact: true })).toBe("−5.00 USDC");
  });

  it.each([null, undefined, "", "abc", NaN, Infinity])("shows — for %s", (amount) => {
    expect(formatUsdc(amount)).toBe("—");
  });
});

it("short, for buttons, drops the unit and empty cents", () => {
  expect(formatUsdc("300.00", { short: true })).toBe("$300");
  expect(formatUsdc("1250.5", { short: true })).toBe("$1,250.50");
  expect(formatUsdc(null, { short: true })).toBe("—");
});

describe("splitUsdc", () => {
  it("separates the unit", () => {
    expect(splitUsdc("300")).toEqual({ value: "$300.00", unit: "USDC" });
    expect(splitUsdc(null)).toEqual({ value: "—", unit: "" });
  });
});

it("no order, marketplace or wallet screen prints USD", () => {
  const folders = ["components/orders", "components/marketplace", "components/wallet", "app/app/orders", "app/marketplace"];
  const offenders = folders.flatMap((folder) =>
    readdirSync(path.join("src", folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))
      .map((file) => path.join("src", folder, file))
      .filter((file) => /\bUSD\b/.test(readFileSync(file, "utf8")))
  );
  expect(offenders).toEqual([]);
});
