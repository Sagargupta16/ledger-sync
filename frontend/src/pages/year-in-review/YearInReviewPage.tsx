import { Flame } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import { PeriodSettlingBar, PeriodSettlingContent } from '@/components/shared/PeriodSettling'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { useChartDimensions } from '@/hooks/useChartDimensions'

import DayOfWeekSection from './components/DayOfWeekSection'
import MonthlyBreakdownChart from './components/MonthlyBreakdownChart'
import YearHeatmapSection from './components/YearHeatmapSection'
import YearInsightsPanel from './components/YearInsightsPanel'
import YearReviewControls from './components/YearReviewControls'
import YearStatsGrid from './components/YearStatsGrid'
import { useYearInReview } from './useYearInReview'

const PAGE_TITLE = 'Year in Review'
const PAGE_SUBTITLE = 'Your annual financial highlights and insights'

export default function YearInReviewPage() {
  const dims = useChartDimensions()
  const review = useYearInReview()

  if (review.isError) {
    return (
      <PageErrorState
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
        message="We could not load your ledger dates, daily summaries, and preferences. Check your connection and try again."
        onRetry={review.retry}
      />
    )
  }

  if (review.isLoading) return <PageSkeleton />

  if (!review.hasData) {
    return (
      <PageContainer>
        <PageHeader title={PAGE_TITLE} subtitle={PAGE_SUBTITLE} />
        <EmptyState
          icon={Flame}
          title="No transaction data yet"
          description="Upload your bank statements to see your annual financial review: spending heatmaps, streaks, and year-over-year highlights."
          actionLabel="Upload Data"
          actionHref="/upload"
          variant="card"
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
      />
      <StickyToolbar inline label="Year and heatmap metric">
        <YearReviewControls review={review} />
        <PeriodSettlingBar active={review.isSettling} />
      </StickyToolbar>
      {review.refreshFailed && <RefreshFailedNotice onRetry={review.retry} />}
      <PeriodSettlingContent settling={review.isSettling}>
        <PartialPeriodNotice
          label={review.periodLabel}
          daysElapsed={review.stats.elapsedDays}
          daysTotal={review.grid.length}
          treatment="Totals and averages cover the days so far."
        />
        <YearStatsGrid stats={review.stats} />
        <MonthlyBreakdownChart monthlyBarData={review.monthlyBarData} dims={dims} />
        <YearHeatmapSection review={review} />
        <div className="grid grid-cols-1 gap-tile xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <DayOfWeekSection grid={review.grid} />
          <YearInsightsPanel stats={review.stats} />
        </div>
      </PeriodSettlingContent>
    </PageContainer>
  )
}
