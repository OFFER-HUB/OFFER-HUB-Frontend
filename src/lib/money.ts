export interface FormatUsdcOptions {
  /** If true, omit the leading dollar sign. */
  compact?: boolean;
  /** If true, prepend a sign (+ or −) based on the amount's sign. */
  sign?: boolean;
}

/**
 * Formats a USDC amount.
 *
 * - Default: `$1,250.00 USDC`
 * - Compact: `1,250.00 USDC`
 * - Sign: `+$5.00 USDC` or `−$5.00 USDC`
 *
 * Returns an em dash (`—`) for invalid, null, or undefined amounts.
 */
export function formatUsdc(
  amount: string | number | null | undefined,
  opts: FormatUsdcOptions = {}
): string {
  const { compact = false, sign = false } = opts;

  if (amount === null || amount === undefined) return "—";

  const value = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(value)) return "—";

  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const absolute = Math.abs(value);
  const formattedNumber = formatter.format(absolute);

  const signPrefix = sign ? (value >= 0 ? "+" : "−") : "";
  const dollarPrefix = compact ? "" : "$";

  return `${signPrefix}${dollarPrefix}${formattedNumber} USDC`;
}