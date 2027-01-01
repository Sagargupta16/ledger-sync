import { motion } from 'motion/react'

import {
  CohortSpendingAnalysis,
  EnhancedSubcategoryAnalysis,
  ExpenseTreemap,
  MultiCategoryTimeAnalysis,
  TopMerchants,
} from '@/components/analytics'
import { FilterBanner } from '@/components/shared/FilterBanner'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import { PeriodSettlingBar, PeriodSettlingContent } from '@/components/shared/PeriodSettling'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { SCROLL_FADE_UP } from '@/constants/animations'

import BudgetRuleAnalysis from './components/BudgetRuleAnalysis'
import ExpenseTrendSection from './components/ExpenseTrendSection'
import SpendingMetricGrid from './components/SpendingMetricGrid'
import { useSpendingAnalysis } from './useSpendingAnalysis'

export default function SpendingAnalysisPage() {
  const {
    categoryFilter, selectedCategoryFilter, clearCategoryFilter,
    timeFilterProps, dateRangeCompat, partialPeriod, noCompleteMonthBasis, isLoading, isSettling, isError, refreshFailed, retry,
    totalSpending, monthlyAvgSpending, monthlyAvgSubtitle, monthlyAvgLineLabel, savings,
    categoriesCount, subcategoriesCount,
    topCategory, topCategoryAmount,
    spendingBreakdown, spendingChartData,
    budgetRuleMetrics,
    needsTarget, wantsTarget, savingsTarget,
    monthlyTrendData, monthSoFar, peakExpense,
    rollingAvgPointCount, rollingAvgMonths,
  } = useSpendingAnalysis()

  if (isError) {
    return (
      <PageErrorState
        title="Expense Analysis"
        subtitle="Track and analyze your spending patterns"
        message="We could not load your transactions or spending preferences. Your saved data is unchanged."
        onRetry={retry}
      />
    )
  }

  if (isLoading) return <PageSkeleton />

  // The budget rule is hidden under a category filter, so the notice must not name it.
  const paced = categoryFilter ? 'the monthly average covers' : 'the budget-rule shares and the monthly average cover'
  const averaged = categoryFilter ? 'The monthly average covers' : 'The budget-rule shares and the monthly average cover'

  return (
    <PageContainer>
      <PageHeader
        title="Expense Analysis"
        subtitle="Track and analyze your spending patterns"
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...timeFilterProps} />
        <PeriodSettlingBar active={isSettling} />
      </StickyToolbar>

      {refreshFailed && <RefreshFailedNotice onRetry={retry} />}

      <FilterBanner value={selectedCategoryFilter} label="Category" onClear={clearCategoryFilter} />

      <PeriodSettlingContent settling={isSettling}>
        {partialPeriod && (
          <PartialPeriodNotice
            label={partialPeriod.label}
            daysElapsed={partialPeriod.daysElapsed}
            daysTotal={partialPeriod.daysTotal}
            treatment={
              noCompleteMonthBasis
                ? `There is no completed month in this range, so ${paced} the month so far. Read ${categoryFilter ? 'it' : 'them'} as a running pace, not a result.`
                : `Total Spending includes it. ${averaged} completed months only${categoryFilter ? '.' : ', so a month with rent paid but salary pending cannot read as overspending.'}${monthSoFar ? ' The expense trend shows it faded, up to today.' : ''}`
            }
          />
        )}

        <SpendingMetricGrid
          totalSpending={totalSpending}
          monthlyAvgSpending={monthlyAvgSpending}
          monthlyAvgSubtitle={monthlyAvgSubtitle}
          monthlyTrendData={monthlyTrendData}
          topCategory={topCategory}
          topCategoryAmount={topCategoryAmount}
          categoriesCount={categoriesCount}
          subcategoriesCount={subcategoriesCount}
        />

        <ExpenseTrendSection
          monthlyTrendData={monthlyTrendData}
          monthSoFar={monthSoFar}
          peakExpense={peakExpense}
          monthlyAvgSpending={monthlyAvgSpending}
          monthlyAvgLineLabel={monthlyAvgLineLabel}
          rollingAvgPointCount={rollingAvgPointCount}
          rollingAvgMonths={rollingAvgMonths}
        />

        {/* Shares of income mean nothing for one category: the only income
            booked "in" it is none, which scored every leg 0% and on target. */}
        {!categoryFilter && (
          <BudgetRuleAnalysis
            needsTarget={needsTarget}
            wantsTarget={wantsTarget}
            savingsTarget={savingsTarget}
            spendingChartData={spendingChartData}
            spendingBreakdown={spendingBreakdown}
            budgetRuleMetrics={budgetRuleMetrics}
            savings={savings}
          />
        )}

        <motion.div {...SCROLL_FADE_UP}>
          <ExpenseTreemap dateRange={dateRangeCompat} categoryFilter={categoryFilter} />
        </motion.div>
        <motion.div {...SCROLL_FADE_UP}>
          {/* No dateRange: the merchant rollup is whole-ledger, so the card
              states its own all-time scope instead of taking a window it cannot
              apply. */}
          <TopMerchants categoryFilter={categoryFilter} />
        </motion.div>
        {/* Neither this card nor Spending patterns can narrow to one category. */}
        {!categoryFilter && (
          <motion.div {...SCROLL_FADE_UP}>
            <MultiCategoryTimeAnalysis dateRange={dateRangeCompat} />
          </motion.div>
        )}
        <motion.div {...SCROLL_FADE_UP}>
          <EnhancedSubcategoryAnalysis
            key={categoryFilter ?? 'all'}
            dateRange={dateRangeCompat}
            categoryFilter={categoryFilter}
          />
        </motion.div>
        {!categoryFilter && (
          <motion.div {...SCROLL_FADE_UP}>
            <CohortSpendingAnalysis />
          </motion.div>
        )}
      </PeriodSettlingContent>
    </PageContainer>
  )
}
