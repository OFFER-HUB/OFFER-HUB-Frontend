import { formatPct, pctVsPrevious } from "@/lib/earnings-utils";
import { cn } from "@/lib/cn";
import type { WalletMonthlyStats } from "@/types/wallet.types";
import { formatUsdc } from "@/lib/money";

interface WalletMonthlyMetricsProps {
  monthly: WalletMonthlyStats;
}

export function WalletMonthlyMetrics({
  monthly,
}: WalletMonthlyMetricsProps): React.JSX.Element {
  const earningsPercentage = pctVsPrevious(
    monthly.currentMonthEarnings,
    monthly.previousMonthEarnings
  );
  const spendingPercentage = pctVsPrevious(
    monthly.currentMonthSpending,
    monthly.previousMonthSpending
  );

  return (
    <section className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="rounded-3xl bg-white p-6 shadow-[var(--shadow-neumorphic-light)] transition-all duration-300 dark:bg-slate-900 dark:shadow-[var(--shadow-neumorphic-dark)]">
        <p className="text-sm font-medium text-text-secondary">Earned this month</p>
        <p className="mb-2 text-xs text-text-secondary">From completed orders</p>
        <p className="text-2xl font-bold text-text-primary sm:text-3xl">
          {formatUsdc(monthly.currentMonthEarnings)}
        </p>
        <p
          className={cn(
            "mt-2 text-xs font-medium",
            earningsPercentage === null && "text-text-secondary",
            earningsPercentage !== null &&
              (earningsPercentage >= 0 ? "text-success" : "text-error")
          )}
        >
          {earningsPercentage === null
            ? "No comparison last month"
            : `${formatPct(earningsPercentage)} vs last month`}
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-[var(--shadow-neumorphic-light)] transition-all duration-300 dark:bg-slate-900 dark:shadow-[var(--shadow-neumorphic-dark)]">
        <p className="text-sm font-medium text-text-secondary">Withdrawn this month</p>
        <p className="mb-2 text-xs text-text-secondary">Completed withdrawals</p>
        <p className="text-2xl font-bold text-text-primary sm:text-3xl">
          {formatUsdc(monthly.currentMonthSpending)}
        </p>
        <p
          className={cn(
            "mt-2 text-xs font-medium",
            spendingPercentage === null && "text-text-secondary",
            spendingPercentage !== null &&
              (spendingPercentage <= 0 ? "text-success" : "text-warning")
          )}
        >
          {spendingPercentage === null
            ? "No comparison last month"
            : `${formatPct(spendingPercentage)} vs last month`}
        </p>
      </div>
    </section>
  );
}
