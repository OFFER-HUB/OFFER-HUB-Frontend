/**
 * How money reads on every screen. The rules are in docs/standards/glossary.md (Money).
 *
 * Only a bank payout quote shows local currency, and it formats that itself.
 */
export interface FormatUsdcOptions {
  /** "300.00 USDC", for table rows, chips and tight cards. */
  compact?: boolean;
  /** "+$5.00 USDC" / "−$5.00 USDC", for money in and out. */
  sign?: boolean;
  /** "$300", or "$300.50" when there are cents. For buttons. */
  short?: boolean;
}

const UNIT = "USDC";
const NO_AMOUNT = "—";

const CENTS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "never",
});

type Amount = string | number | null | undefined;

/** "$1,250.00 USDC". An amount that is missing or not a number shows as "—". */
export function formatUsdc(amount: Amount, { compact = false, sign = false, short = false }: FormatUsdcOptions = {}): string {
  const text = String(amount ?? "").trim();
  const value = Number(text);
  if (text === "" || !Number.isFinite(value)) return NO_AMOUNT;

  // Formatting the string keeps its decimals exact ("1.005" rounds up); typings only accept a number
  const cents = CENTS.format(text as unknown as number);
  const isZero = cents === "0.00";
  const prefix = isZero ? "" : value < 0 ? "−" : sign ? "+" : "";
  if (short) return `${prefix}$${cents.replace(/\.00$/, "")}`;
  return `${prefix}${compact ? "" : "$"}${cents} ${UNIT}`;
}

/** The same text in two pieces, for headings that print the unit smaller than the number. */
export function splitUsdc(amount: Amount): { value: string; unit: string } {
  const [value, unit = ""] = formatUsdc(amount).split(" ");
  return { value, unit };
}
