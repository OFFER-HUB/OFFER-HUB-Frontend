import { formatUsdc } from "@/lib/money";

describe("formatUsdc", () => {
  test("default formatting", () => {
    expect(formatUsdc(3000)).toBe("$3,000.00 USDC");
    expect(formatUsdc("1234.5")).toBe("$1,234.50 USDC");
  });

  test("compact formatting", () => {
    expect(formatUsdc(3000, { compact: true })).toBe("3,000.00 USDC");
  });

  test("sign formatting", () => {
    expect(formatUsdc(5, { sign: true })).toBe("+$5.00 USDC");
    expect(formatUsdc(-5, { sign: true })).toBe("−$5.00 USDC");
  });

  test("invalid amount", () => {
    expect(formatUsdc(null)).toBe("—");
    expect(formatUsdc(undefined)).toBe("—");
    expect(formatUsdc("abc")).toBe("—");
  });
});