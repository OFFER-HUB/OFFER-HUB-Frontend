import { describe, expect, it } from "vitest";
import { formatFileSize, truncateMiddle } from "@/lib/attachment-files";

describe("formatFileSize", () => {
  it.each([
    [512, "512 B"],
    [1024, "1 KB"],
    [2_516_582, "2.4 MB"],
    [3 * 1024 ** 3, "3 GB"],
    [3000 * 1024 ** 3, "3000 GB"],
  ])("%d bytes: %s", (bytes, text) => expect(formatFileSize(bytes)).toBe(text));
});

describe("truncateMiddle", () => {
  it("keeps the start and the end", () => {
    expect(truncateMiddle("logo.png", 10)).toBe("logo.png");
    const short = truncateMiddle("brand-kit-for-the-shop-final.zip", 15);
    expect(short).toHaveLength(15);
    expect(short.endsWith("al.zip")).toBe(true);
  });
});
