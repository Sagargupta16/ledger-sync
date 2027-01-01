import type { KeyboardEvent } from 'react'

import { motion, AnimatePresence } from 'motion/react'
import { TrendingUp, TrendingDown, Upload, Percent, PiggyBank } from 'lucide-react'
import { colors } from '@/constants/colors'
import EmptyState from '@/components/shared/EmptyState'
import PageErrorState from '@/components/shared/PageErrorState'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import LoadingSkeleton, { CardGridSkeleton } from '@/components/shared/LoadingSkeleton'
import { StatTiles } from '@/components/shared/StatTiles'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { useComparisonData } from './useComparisonData'
import { PeriodSelector } from './components/PeriodSelector'
import { KpiCard } from './components/KpiCard'
import { QuickStat } from './components/QuickStat'
import { CategorySlopeChart } from './components/CategorySlopeChart'
import { CategorySection } from './components/CategorySection'

/** The category with the most spend in a period. */
function topExpense(categories: Record<string, { expense: number }>) {
  const [name, value] = Object.entries(categories).reduce<[string, number]>(
    (top, [category, totals]) => (totals.expense > top[1] ? [category, totals.expense] : top),
    ['', 0],
  )
  return { name, value }
}

const COMPARISON_MODES = [
  ['month', 'Month'],
  ['year', 'Year'],
  ['fy', 'FY'],
] as const

type ComparisonMode = (typeof COMPARISON_MODES)[number][0]

function handleModeKeyDown(
  event: KeyboardEvent<HTMLButtonElement>,
  mode: ComparisonMode,
  setMode: (nextMode: ComparisonMode) => void,
) {
  const currentIndex = COMPARISON_MODES.findIndex(([value]) => value === mode)
  let nextIndex: number

  if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % COMPARISON_MODES.length
  else if (event.key === 'ArrowLeft') {
    nextIndex = (currentIndex - 1 + COMPARISON_MODES.length) % COMPARISON_MODES.length
  } else if (event.key === 'Home') nextIndex = 0
  else if (event.key === 'End') nextIndex = COMPARISON_MODES.length - 1
  else return

  event.preventDefault()
  setMode(COMPARISON_MODES[nextIndex][0])
  const tabs =
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
  tabs?.[nextIndex]?.focus()
}

export default function ComparisonPage() {
  const {
    isLoading, isError, refreshFailed, retry, transactions,
    mode, setMode,
    monthOptions, yearOptions, fyOptions,
    effectiveMonthA, effectiveMonthB,
    yearA, yearB, fyA, fyB,
    setMonthA, setMonthB, setYearA, setYearB, setFyA, setFyB,
    periodA, periodB, partialPeriod,
    expenseDeltas, incomeDeltas,
    insights,
  } = useComparisonData()

  if (isLoading) {
    return (
      <PageContainer>
        <LoadingSkeleton className="h-10 w-72" />
        <CardGridSkeleton count={4} cols="grid-cols-1 sm:grid-cols-2" />
      </PageContainer>
    )
  }

  if (isError) {
    return (
      <PageErrorState
        title="Comparison"
        subtitle="Compare financial metrics across time periods"
        onRetry={retry}
      />
    )
  }

  if (transactions.length === 0) {
    return (
      <PageContainer>
        <PageHeader
          title="Comparison"
          subtitle="Compare financial metrics across time periods"
        />
        <EmptyState
          title="No transactions yet"
          description="Upload your Excel data to start comparing periods."
          icon={Upload}
          actionLabel="Upload Data"
          actionHref="/upload"
        />
      </PageContainer>
    )
  }

  const topA = topExpense(periodA.categories)
  const topB = topExpense(periodB.categories)

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader
        title="Comparison"
        subtitle="Compare financial metrics across time periods"
      />

      {/* Period type + Period A vs B, pinned so either side can change from
          anywhere on the page. A vs B share one row even on a phone. */}
      <StickyToolbar inline label="Comparison periods">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div
            className="pill-group flex items-center self-start"
            role="tablist"
            aria-label="Comparison period type"
          >
            {COMPARISON_MODES.map(([val, label]) => (
              <motion.button
                key={val}
                type="button"
                role="tab"
                aria-selected={mode === val}
                tabIndex={mode === val ? 0 : -1}
                onClick={() => setMode(val)}
                onKeyDown={(event) => handleModeKeyDown(event, val, setMode)}
                className="pill-option relative min-h-11 px-4 text-sm font-medium lg:pointer-fine:min-h-9"
                whileTap={{ scale: 0.97 }}
              >
                {mode === val && (
                  <motion.div
                    layoutId="comparisonModeTab"
                    className="pill-thumb"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </motion.button>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:gap-3"
          >
            <PeriodSelector
              mode={mode} label="period A"
              monthOptions={monthOptions} yearOptions={yearOptions} fyOptions={fyOptions}
              month={effectiveMonthA} year={yearA} fy={fyA}
              onMonth={setMonthA} onYear={setYearA} onFy={setFyA}
            />
            <span className="text-sm font-medium text-muted-foreground">vs</span>
            <PeriodSelector
              mode={mode} label="period B"
              monthOptions={monthOptions} yearOptions={yearOptions} fyOptions={fyOptions}
              month={effectiveMonthB} year={yearB} fy={fyB}
              onMonth={setMonthB} onYear={setYearB} onFy={setFyB}
            />
          </motion.div>
        </div>
      </StickyToolbar>

      {refreshFailed && <RefreshFailedNotice onRetry={retry} />}

      {partialPeriod && (
        <PartialPeriodNotice
          label={partialPeriod.label}
          daysElapsed={partialPeriod.daysElapsed}
          daysTotal={partialPeriod.daysTotal}
          treatment={`Both periods are cut to the first ${partialPeriod.daysElapsed === 1 ? 'day' : `${partialPeriod.daysElapsed} days`} so the comparison is like-for-like.`}
        />
      )}

      {/* KPI Overview */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${periodA.label}-${periodB.label}`}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          <StatTiles label="Period comparison">
          <KpiCard title="Income" valueA={periodA.income} valueB={periodB.income} labelA={periodA.label} labelB={periodB.label} color={colors.financial.income} icon={<TrendingUp />} index={0} />
          <KpiCard title="Expenses" valueA={periodA.expense} valueB={periodB.expense} labelA={periodA.label} labelB={periodB.label} color={colors.financial.expense} invertChange icon={<TrendingDown />} index={1} />
          <KpiCard title="Savings" valueA={periodA.savings} valueB={periodB.savings} labelA={periodA.label} labelB={periodB.label} color={colors.financial.savings} icon={<PiggyBank />} index={2} tone="ink" />
          <KpiCard title="Savings Rate" valueA={periodA.savingsRate} valueB={periodB.savingsRate} labelA={periodA.label} labelB={periodB.label} color={colors.app.blue} isPercent icon={<Percent />} index={3} />
          </StatTiles>
        </motion.div>
      </AnimatePresence>

      {/* Category Ranks (Slope Chart) */}
      <CategorySlopeChart deltas={expenseDeltas} periodA={periodA} periodB={periodB} />

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 gap-tile">
        <CategorySection
          title="Expense Categories"
          deltas={expenseDeltas}
          periodA={periodA} periodB={periodB}
          invertChange
          delay={0.04}
        />
        <CategorySection
          title="Income Categories"
          deltas={incomeDeltas}
          periodA={periodA} periodB={periodB}
          delay={0.08}
        />
      </div>

      {/* Quick Stats */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }} className="ledger-panel p-panel">
        <h2 className="text-panel-title">Quick Stats</h2>
        <p className="mb-4 mt-1 text-xs text-muted-foreground">{periodB.label}, against {periodA.label}</p>
        <div className="grid grid-cols-1 gap-tile min-[360px]:grid-cols-2 lg:grid-cols-4">
          <QuickStat label="Transactions" valueA={periodA.transactions} valueB={periodB.transactions} />
          <QuickStat label="Avg Daily Spend" valueA={periodA.expense / periodA.days} valueB={periodB.expense / periodB.days} isCurrency />
          <QuickStat label="Categories Used" valueA={Object.keys(periodA.categories).length} valueB={Object.keys(periodB.categories).length} />
          <QuickStat label="Top Expense" valueA={topA.value} valueB={topB.value} nameA={topA.name} nameB={topB.name} isCurrency />
        </div>
      </motion.div>

      {/* Insights */}
      {insights.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }} className="ledger-panel p-panel">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-panel-title">Key Insights</h2>
          </div>
          <div className="divide-y divide-[var(--hairline-1)]">
            {insights.map((insight, i) => (
              <motion.div key={insight} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.015, 0.1), duration: 0.18 }} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="w-1.5 h-1.5 rounded-full bg-app-blue mt-1.5 shrink-0" />
                <p className="text-sm text-foreground">{insight}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </PageContainer>
  )
}
