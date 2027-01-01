import { lazy, Suspense, useMemo } from 'react'

import { ArrowUpRight, CalendarRange } from 'lucide-react'
import { Link } from 'react-router'

import InvestmentFlowSummary from '@/components/analytics/InvestmentFlowSummary'
import SourcePanel from '@/components/analytics/SourcePanel'
import { CardGridSkeleton, ChartSkeleton, PanelSkeleton } from '@/components/shared/LoadingSkeleton'
import { PeriodSettlingContent } from '@/components/shared/PeriodSettling'
import QuickInsights from '@/components/shared/QuickInsights'
import { Button, Money } from '@/components/ui'
import { ROUTES } from '@/constants'
import type { RecurringTransaction } from '@/hooks/api/useAnalyticsV2'
import type { useDashboardMetrics } from '@/hooks/useDashboardMetrics'
import { getTodayKey } from '@/lib/dateUtils'
import { formatCurrency, formatDate } from '@/lib/formatters'
import { summarizeRecurringCommitments } from '@/lib/recurringCalculations'

// The chart kit and the chat adapters load after the page's own figures. Each
// fallback matches its component's footprint.
const MonthlyFlowChart = lazy(() => import('@/components/analytics/MonthlyFlowChart'))
const FinancialHealthScore = lazy(() => import('@/components/analytics/FinancialHealthScore'))
const SafeToSpendCard = lazy(() => import('@/components/analytics/SafeToSpendCard'))
const WeeklyRecapCard = lazy(() => import('@/components/analytics/WeeklyRecapCard'))
const WatchTiles = lazy(() => import('@/components/analytics/WatchTiles'))

/** The long Dashboard: every card, chart and panel, one after another. */
export default function DashboardFull({ metrics, recurring, onFocusCurrentFY }: Readonly<{
  metrics: ReturnType<typeof useDashboardMetrics>
  recurring: readonly RecurringTransaction[]
  onFocusCurrentFY: () => void
}>) {
  const {
    dataDateRange, dateRange, isSettling,
    ageOfMoney, daysOfBuffering,
    incomeBreakdown, cashbacksTotal, incomeChartData, expenseChartData,
    monthlyFlow, monthlyFlowSoFar, momChanges,
    investmentTransfers, hasInvestmentMappings,
  } = metrics

  // Fixed Commitments from active recurring.
  //
  // Commitments only, confirmed OR detected recently. Requiring is_confirmed read
  // 0 until rows are confirmed on the Subscriptions page, so a ledger full of
  // real rent reported no fixed costs. Habit rows (the daily lunch) are excluded
  // because they repeat without being owed. The shared params object keeps this on
  // the same cache entry as every other "active commitments" reader.
  const fixedCommitments = useMemo(
    () => recurring.filter((r) => r.type === 'Expense'),
    [recurring],
  )
  const today = getTodayKey()
  const commitmentSummary = useMemo(
    () => summarizeRecurringCommitments(fixedCommitments, today),
    [fixedCommitments, today],
  )
  const { needsReview, unassessed } = commitmentSummary
  const leftOutCount = needsReview.count + unassessed.count

  const incomeBreakdownTotal = useMemo(
    () => Object.values(incomeBreakdown ?? {}).reduce((a, b) => a + b, 0),
    [incomeBreakdown],
  )

  return (
    <>
      {/* Today to payday, the last full week and this month so far: none follows
          the time range, so they sit outside the settling wrapper and never dim. */}
      <Suspense fallback={<PanelSkeleton blocks={2} blockClassName="h-16" />}>
        <SafeToSpendCard />
      </Suspense>
      <Suspense fallback={<PanelSkeleton blockClassName="h-28" blocks={2} />}>
        <WeeklyRecapCard />
      </Suspense>
      <Suspense fallback={<CardGridSkeleton count={2} cols="grid-cols-2 lg:grid-cols-4" />}>
        <WatchTiles />
      </Suspense>

      <PeriodSettlingContent settling={isSettling}>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-[var(--hairline-1)] pb-4">
          <p className="text-xs leading-5 text-muted-foreground">
            {dataDateRange.maxDate && <>Latest transaction: <time dateTime={dataDateRange.maxDate}>{formatDate(dataDateRange.maxDate)}</time>. </>}
            Monthly comparisons use complete months.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              icon={<CalendarRange className="size-3.5" />}
              onClick={onFocusCurrentFY}
            >
              Focus current FY
            </Button>
            <Link to={ROUTES.INCOME_EXPENSE_FLOW} className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
              Follow the money <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <Suspense fallback={<ChartSkeleton />}>
          <MonthlyFlowChart data={monthlyFlow} soFar={monthlyFlowSoFar} />
        </Suspense>

        <section className="space-y-3">
          <div>
            <h2 className="text-panel-title text-foreground">Financial pulse</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              The selected period's money flow, liquidity, and recurring load. Computation
              aids from your recorded data, not financial advice.
            </p>
          </div>
          <QuickInsights
            dateRange={dateRange}
            ageOfMoney={ageOfMoney}
            daysOfBuffering={daysOfBuffering}
            fixedCommitmentsMonthly={commitmentSummary.monthlyExpense}
            fixedCount={commitmentSummary.count}
            momChanges={momChanges}
          />
          {leftOutCount > 0 && (
            <aside aria-label="Recurring estimates needing review" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-app-orange/20 bg-app-orange/5 px-4 py-3">
              <p className="min-w-0 text-xs leading-5 text-muted-foreground">
                Fixed costs leave out {formatCurrency(needsReview.monthlyExpense + unassessed.monthlyExpense)}/month
                {' '}from {leftOutCount} {leftOutCount === 1 ? 'bill' : 'bills'} not seen recently. Confirm the ones you still pay.
              </p>
              <Link to={ROUTES.SUBSCRIPTIONS} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
                Review recurring items <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </aside>
          )}
        </section>

        {/* Spending first, then the income that funds it. */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-tile">
          <SourcePanel kind="expense" data={expenseChartData} />
          <SourcePanel kind="income" data={incomeChartData} total={incomeBreakdownTotal}>
            {/* Same figure and label as the band's "Net Cashback Earned"
                card: cashback rows minus cashback shared on. It used to
                read "Cashbacks Earned" over the whole non-taxable list,
                product refunds and reimbursements included. */}
            {cashbacksTotal > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-app-teal">Net Cashback Earned</span>
                <Money value={cashbacksTotal} className="text-app-teal" />
              </div>
            )}
          </SourcePanel>
        </div>

        <InvestmentFlowSummary flows={investmentTransfers} hasMappings={hasInvestmentMappings} />
      </PeriodSettlingContent>

      {/* Same shape as FinancialHealthScore's own loading state. */}
      <Suspense fallback={<PanelSkeleton />}>
        <FinancialHealthScore />
      </Suspense>

      <nav aria-label="Planning shortcuts" className="flex flex-wrap gap-x-6 gap-y-1 border-t border-[var(--hairline-1)] pt-3">
        {[
          { to: ROUTES.TAX_PLANNING, label: 'Salary & RSU planning' },
          { to: ROUTES.BUDGETS, label: 'Set a budget' },
          { to: ROUTES.GOALS, label: 'Track a goal' },
        ].map(({ to, label }) => (
          <Link key={to} to={to} className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
            {label} <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <div className="ledger-ruler" aria-hidden="true" />
    </>
  )
}
