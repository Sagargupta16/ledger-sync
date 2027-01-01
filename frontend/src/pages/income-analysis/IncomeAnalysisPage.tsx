import { useNavigate } from 'react-router'

import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import { FilterBanner } from '@/components/shared/FilterBanner'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import PageNotice from '@/components/shared/PageNotice'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import { PeriodSettlingBar, PeriodSettlingContent } from '@/components/shared/PeriodSettling'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { formatDate } from '@/lib/formatters'

import IncomeMetricGrid from './components/IncomeMetricGrid'
import IncomeSourcesSection from './components/IncomeSourcesSection'
import IncomeTrendSection from './components/IncomeTrendSection'
import { useIncomeAnalysis } from './useIncomeAnalysis'

export default function IncomeAnalysisPage() {
  const navigate = useNavigate()
  const {
    isLoading,
    isSettling,
    isError,
    refreshFailed,
    retry,
    categoryFilter,
    clearCategoryFilter,
    dateRange,
    partialPeriod,
    noCompleteMonthBasis,
    timeFilterProps,
    totalIncome,
    cashbacksTotal,
    peakIncome,
    growthRate,
    primaryIncomeType,
    primaryShare,
    cashbackShare,
    monthlyTrendData,
    monthSoFar,
    rollingAvgPointCount,
    rollingAvgMonths,
    avgIncome,
    incomeSeries,
    earningsPeriodLabel,
    earningStart,
  } = useIncomeAnalysis()

  if (isError) {
    return (
      <PageErrorState
        title="Income Analysis"
        subtitle="Track your income sources and trends"
        message="Your income data could not be loaded. Check your connection and try again."
        onRetry={retry}
      />
    )
  }

  if (isLoading) return <PageSkeleton />

  return (
    <PageContainer className="space-y-tile">
      <PageHeader
        title="Income Analysis"
        subtitle="Track your income sources and trends"
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...timeFilterProps} />
        <PeriodSettlingBar active={isSettling} />
      </StickyToolbar>

      {refreshFailed && <RefreshFailedNotice onRetry={retry} />}

      <FilterBanner value={categoryFilter} label="Source" onClear={clearCategoryFilter} />
      <PeriodSettlingContent settling={isSettling} className="space-y-tile">
        {partialPeriod && (
          <PartialPeriodNotice
            label={partialPeriod.label}
            daysElapsed={partialPeriod.daysElapsed}
            daysTotal={partialPeriod.daysTotal}
            treatment={
              noCompleteMonthBasis
                ? `There is no completed month here to compare against, so the ${monthlyTrendData.length > 1 ? 'trend and average cover' : 'average covers'} the month so far and the growth rate and peak are withheld rather than guessed.`
                : `Total Income includes it. The average, peak and growth rate cover completed months only, so salary that has not landed yet cannot read as income collapsing.${monthSoFar ? ' The trend shows it faded, up to today.' : ''}`
            }
          />
        )}
        <IncomeMetricGrid
          totalIncome={totalIncome}
          primaryIncomeType={primaryIncomeType}
          primaryShare={primaryShare}
          growthRate={growthRate}
          incomeSeries={incomeSeries}
          cashbacksTotal={cashbacksTotal}
          cashbackShare={cashbackShare}
        />
        <PageNotice
          tone="info"
          detail={`${earningStart.date ? `Employment start: ${formatDate(earningStart.date)}, ${earningStart.source === 'saved' ? 'from your settings' : 'from your first salary or freelance entry'}.` : 'Employment start unconfirmed.'} Zero-income months after employment are included.${monthlyTrendData.length > 1 ? ' Chart history follows the selected period.' : ''}`}
        >
          {noCompleteMonthBasis ? 'Income average: month so far; growth unavailable' : `Income average and growth: ${earningsPeriodLabel}`}
        </PageNotice>
        <IncomeTrendSection
          data={monthlyTrendData}
          monthSoFar={monthSoFar}
          peakIncome={peakIncome}
          avgIncome={avgIncome}
          rollingAvgPointCount={rollingAvgPointCount}
          rollingAvgMonths={rollingAvgMonths}
        />
        <IncomeSourcesSection
          dateRange={dateRange}
          categoryFilter={categoryFilter}
          onSelectCategory={(name) => {
            // navigate is typed `void | Promise<void>`; under BrowserRouter it
            // returns undefined and the prop expects void.
            void navigate(`/transactions?type=Income&category=${encodeURIComponent(name)}`)
          }}
        />
      </PeriodSettlingContent>
    </PageContainer>
  )
}
