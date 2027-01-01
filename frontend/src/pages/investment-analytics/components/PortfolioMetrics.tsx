import { DollarSign, PieChart, Target, TrendingUp, Wallet } from 'lucide-react'

import { ProgressBar } from '@/components/shared'
import MetricCard from '@/components/shared/MetricCard'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatCurrency, formatPercent, getActiveLocale } from '@/lib/formatters'

interface PortfolioMetricsProps {
  totalInvestmentValue: number
  /** Accounts holding money today: the holdings the allocation card draws. */
  investmentAccountsCount: number
  /** Investment accounts now at zero. */
  closedAccountsCount?: number
  netInvestmentPL: number
  plPercent: number
  /**
   * Largest single holding by amount invested. Allocation mix is a cost-basis
   * fact the statements DO support, unlike any rate of return.
   */
  topHolding: { name: string; value: number; percentage?: string } | null
  monthlyInvestmentTarget: number
  currentMonthInvestment: number
  targetProgress: number
  isLoading: boolean
}

export function PortfolioMetrics(props: Readonly<PortfolioMetricsProps>) {
  const {
    totalInvestmentValue,
    investmentAccountsCount,
    closedAccountsCount = 0,
    netInvestmentPL,
    plPercent,
    topHolding,
    monthlyInvestmentTarget,
    currentMonthInvestment,
    targetProgress,
    isLoading,
  } = props

  // Prefer the share the hook computed over the positive-balance accounts; the
  // net total can be smaller than the sum of the listed accounts.
  let topHoldingShare = 0
  if (topHolding?.percentage !== undefined) {
    topHoldingShare = Number.parseFloat(topHolding.percentage)
  } else if (topHolding && totalInvestmentValue > 0) {
    topHoldingShare = (topHolding.value / totalInvestmentValue) * 100
  }
  const targetMet = targetProgress >= 100

  return (
    <div
      className={`grid grid-cols-1 gap-tile min-[360px]:grid-cols-2 ${
        monthlyInvestmentTarget > 0 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
      }`}
    >
      <MetricCard
        title="Total Investment Value"
        value={formatCurrency(totalInvestmentValue)}
        subtitle="Net contributions (book value)"
        icon={TrendingUp}
        color="green"
        hero
        isLoading={isLoading}
      />
      <MetricCard
        title="Portfolio Assets"
        value={investmentAccountsCount.toLocaleString(getActiveLocale())}
        subtitle={closedAccountsCount > 0 ? `${closedAccountsCount.toLocaleString(getActiveLocale())} closed` : 'Investment accounts held'}
        icon={Wallet}
        color="blue"
        isLoading={isLoading}
      />
      <MetricCard
        title="Net Investment P&L"
        value={`${netInvestmentPL >= 0 ? '+' : ''}${formatCurrency(netInvestmentPL)}`}
        subtitle={`Since your first transaction, ${formatPercent(plPercent, true)} of portfolio`}
        icon={DollarSign}
        color={netInvestmentPL >= 0 ? 'green' : 'red'}
        isLoading={isLoading}
      />
      {/* Was "Cashflow XIRR". Its terminal value was the very book value those
          contributions produced, so the solved rate described the arithmetic and
          not the portfolio -- it printed a confident -2.9% p.a. on real data.
          A rate of return needs a market value; allocation mix does not, so show
          concentration instead. CostBasisOnlyNotice on the page carries the why. */}
      <MetricCard
        title="Largest Holding"
        value={topHolding ? formatCurrency(topHolding.value) : '-'}
        subtitle={
          topHolding
            ? `${topHolding.name} - ${formatPercent(topHoldingShare)} of invested`
            : 'No holdings yet'
        }
        icon={PieChart}
        color="teal"
        isLoading={isLoading}
        titleInfo="Biggest single investment account by amount contributed, and its share of total invested"
      />
      {monthlyInvestmentTarget > 0 && (
        <div className="metric-card ledger-panel flex flex-col gap-2 p-panel min-[360px]:col-span-2 xl:col-span-1">
          <div className="flex min-h-8 items-start justify-between gap-2">
            <h3 className="text-xs font-medium leading-5 text-muted-foreground">Monthly Target</h3>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-app-orange/15" aria-hidden="true">
              <Target className="size-4 text-app-orange" />
            </span>
          </div>
          <div>
            <p className="metric-value ledger-figure break-words font-semibold leading-tight tracking-tight text-foreground">
              {formatCurrency(monthlyInvestmentTarget)}
            </p>
            <p className="mt-1.5 flex items-center justify-between gap-2 text-xs leading-5 text-text-tertiary">
              <span><Money value={currentMonthInvestment} className="font-normal text-text-tertiary" /> invested</span>
              <span className={`font-medium tabular-nums ${targetMet ? 'text-app-green' : 'text-app-orange'}`}>
                {formatPercent(targetProgress, false, 0)}
              </span>
            </p>
            <ProgressBar
              value={Math.max(targetProgress, 0)}
              color={targetMet ? colors.app.green : colors.app.orange}
              height={8}
              className="mt-2"
              ariaLabel="Monthly investment target progress"
            />
          </div>
        </div>
      )}
    </div>
  )
}
