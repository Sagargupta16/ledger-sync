import { lazy, Suspense, type ReactNode } from 'react'

import { Upload, CalendarRange } from 'lucide-react'

import { ROUTES } from '@/constants'
import {
  CardGridSkeleton,
  PageSkeleton,
  PanelSkeleton,
} from '@/components/shared/LoadingSkeleton'
import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import EmptyState from '@/components/shared/EmptyState'
import PageErrorState from '@/components/shared/PageErrorState'
import { PeriodSettlingBar } from '@/components/shared/PeriodSettling'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { blockingError, refreshFailed, retryFailed } from '@/lib/queryStatus'
import { getFYFromDate, getTodayKey } from '@/lib/dateUtils'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { useDashboardMetrics } from '@/hooks/useDashboardMetrics'
import { RECURRING_COMMITMENTS_PARAMS } from '@/hooks/api/recurringCommitmentsParams'
import { useRecurringTransactions } from '@/hooks/api/useAnalyticsV2'

import DashboardViewSwitch from './dashboard/DashboardViewSwitch'
import { periodLabel } from './dashboard/periodLabel'
import { useDashboardView } from './dashboard/useDashboardView'

// Dashboard is an eager route, so anything it imports statically is
// modulepreloaded on every entry, including the anonymous Home page. Both views
// draw charts, so each loads on demand and keeps the chart kit off that path.
const DashboardTiles = lazy(() => import('./dashboard/DashboardTiles'))
const DashboardFull = lazy(() => import('./dashboard/DashboardFull'))
const SafeToSpendCard = lazy(() => import('@/components/analytics/SafeToSpendCard'))

const SUBTITLE = 'Monitor cash flow, financial health, and account activity.'
const TILES_FALLBACK = <CardGridSkeleton count={8} cols="grid-cols-2 lg:grid-cols-3" />
const FULL_FALLBACK = <PanelSkeleton blocks={3} blockClassName="h-32" />

function DashboardEmpty({ hasHistory, onViewAll, toolbar, viewSwitch }: Readonly<{
  hasHistory: boolean
  onViewAll: () => void
  toolbar: ReactNode
  viewSwitch: ReactNode
}>) {
  const empty = hasHistory ? {
    icon: CalendarRange,
    title: 'No transactions in this period',
    description: 'Pick another period above, or open your full history.',
    actionLabel: 'View all history',
    onAction: onViewAll,
  } : {
    icon: Upload,
    title: 'No transactions yet',
    description: 'Upload a bank statement to unlock your spending breakdowns, insights, and health score.',
    actionLabel: 'Upload Data',
    actionHref: ROUTES.UPLOAD,
  }
  return (
    <PageContainer>
      <PageHeader title="Dashboard" subtitle={SUBTITLE} action={hasHistory && viewSwitch} actionBeside />
      {hasHistory && toolbar}
      {/* Safe to spend is about today, so an empty period still shows it. */}
      {hasHistory && (
        <Suspense fallback={<PanelSkeleton blocks={2} blockClassName="h-16" />}>
          <SafeToSpendCard />
        </Suspense>
      )}
      <EmptyState {...empty} variant="card" />
    </PageContainer>
  )
}

export default function DashboardPage() {
  const [view, setView] = useDashboardView()
  const isFull = view === 'full'
  // The tiles show none of the pulse or quick-insight figures, so they do not wait for them.
  const metrics = useDashboardMetrics({ includeQuickInsights: isFull })
  const {
    viewMode, setViewMode,
    currentYear, setCurrentYear,
    currentMonth, setCurrentMonth,
    currentFY, setCurrentFY,
    fiscalYearStartMonth,
    dataDateRange, dateRange,
    isSummaryLoading, hasTransactionsInRange, isError, refreshFailed: metricsRefreshFailed, retry,
    isSettling, hasPulse,
    filteredTotals, expenseChartData,
  } = metrics

  // Only the full view reads commitments; startup prefetch already asks for them.
  const recurringQuery = useRecurringTransactions(RECURRING_COMMITMENTS_PARAMS)
  const viewReads = isFull ? [recurringQuery] : []

  // One snapshot gates the page: the rollups, and in the full view
  // `/api/dashboard-metrics/pulse` too, settle together, so nothing fills in
  // after first paint.
  const pageError = isError || blockingError(viewReads)
  const pageLoading = !pageError && (isSummaryLoading || (isFull && recurringQuery.isLoading))
  const showRefreshNotice = metricsRefreshFailed || refreshFailed(viewReads)
  const retryDashboard = () => {
    retry()
    void retryFailed(viewReads)
  }
  const focusCurrentFY = () => {
    setCurrentFY(getFYFromDate(getTodayKey(), fiscalYearStartMonth))
    setViewMode('fy')
  }

  const timeToolbar = (
    <StickyToolbar inline label="Time range">
      <AnalyticsTimeFilter
        viewMode={viewMode} onViewModeChange={setViewMode}
        currentYear={currentYear} currentMonth={currentMonth} currentFY={currentFY}
        onYearChange={setCurrentYear} onMonthChange={setCurrentMonth} onFYChange={setCurrentFY}
        minDate={dataDateRange.minDate} maxDate={dataDateRange.maxDate}
        fiscalYearStartMonth={fiscalYearStartMonth}
      />
      <PeriodSettlingBar active={isSettling} />
    </StickyToolbar>
  )

  const viewSwitch = <DashboardViewSwitch view={view} onChange={setView} />

  if (pageLoading) return <PageSkeleton />

  if (pageError) {
    return (
      <PageErrorState
        title="Dashboard"
        subtitle={SUBTITLE}
        onRetry={retryDashboard}
        // The view is remembered, so an error in Full must not hide the way back to the tiles.
        action={viewSwitch}
      />
    )
  }

  // First-run: no transactions at all. Show a single full-page prompt to upload
  // instead of a grid of empty widgets. With history, only the full view stops
  // here: most tiles do not follow the period, so an empty one still has them.
  const hasHistory = Boolean(dataDateRange.maxDate)
  if (!hasTransactionsInRange && (isFull || !hasHistory)) {
    return (
      <DashboardEmpty
        hasHistory={hasHistory}
        viewSwitch={viewSwitch}
        onViewAll={() => setViewMode('all_time')}
        toolbar={timeToolbar}
      />
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        subtitle={SUBTITLE}
        action={viewSwitch}
        actionBeside
      />

      {timeToolbar}

      {showRefreshNotice && <RefreshFailedNotice onRetry={retryDashboard} />}

      {isFull ? (
        <Suspense fallback={FULL_FALLBACK}>
          {/* Coming from the tiles the pulse is still loading: hold the skeleton, not zeros. */}
          {hasPulse
            ? <DashboardFull metrics={metrics} recurring={recurringQuery.data ?? []} onFocusCurrentFY={focusCurrentFY} />
            : FULL_FALLBACK}
        </Suspense>
      ) : (
        <Suspense fallback={TILES_FALLBACK}>
          <DashboardTiles
            totals={filteredTotals}
            categories={expenseChartData}
            period={periodLabel(dateRange)}
            settling={isSettling}
          />
        </Suspense>
      )}
    </PageContainer>
  )
}
