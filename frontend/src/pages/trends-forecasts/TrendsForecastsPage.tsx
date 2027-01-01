import { CashFlowForecast } from '@/components/analytics'
import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import PageNotice from '@/components/shared/PageNotice'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { rollingAvgCaption } from '@/lib/chartUtils'
import { formatDate } from '@/lib/formatters'

import MonthlyBreakdownTable from './components/MonthlyBreakdownTable'
import MonthlyTrendSection from './components/MonthlyTrendSection'
import SavingsRateSection from './components/SavingsRateSection'
import TrendSummaryGrid from './components/TrendSummaryGrid'
import { useTrendsForecasts } from './useTrendsForecasts'

const PAGE_TITLE = 'Trends & Forecasts'
const PAGE_SUBTITLE = 'Compare completed-month income, spending, and savings patterns'

function employmentStart({ date, source }: ReturnType<typeof useTrendsForecasts>['earningStart']): string {
  if (!date) return 'Employment start unconfirmed.'
  const day = formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' })
  return `Employment start: ${day} (from your ${source === 'saved' ? 'settings' : 'first salary'}).`
}

export default function TrendsForecastsPage() {
  const trends = useTrendsForecasts()

  if (trends.isError) {
    return (
      <PageErrorState
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
        message="We could not load your trends, transactions, and preferences. Check your connection and try again."
        onRetry={trends.retry}
      />
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...trends.timeFilterProps} />
      </StickyToolbar>

      {trends.refreshFailed && <RefreshFailedNotice onRetry={trends.retry} />}

      {trends.partialMonth && (
        <PartialPeriodNotice
          label={trends.partialMonth.label}
          daysElapsed={trends.partialMonth.daysElapsed}
          daysTotal={trends.partialMonth.daysTotal}
          treatment={`${trends.monthSoFar ? 'The monthly charts show it faded, up to today. ' : ''}Averages, peaks and the month-on-month table cover completed months only, so a half-month of income cannot masquerade as a spending win.`}
        />
      )}

      <TrendSummaryGrid metrics={trends.metrics} isLoading={trends.isLoading} />
      {!trends.isLoading && trends.monthlyTrendWithAvg.length > 0 && (
        <PageNotice
          tone="info"
          detail={[
            employmentStart(trends.earningStart),
            'Zero-income months after employment are included. Chart history follows the selected period.',
            rollingAvgCaption(trends.rollingAvgPointCount, trends.rollingAvgMonths),
          ].filter(Boolean).join(' ')}
        >
          Averages: {trends.earningsPeriodLabel}
        </PageNotice>
      )}
      <MonthlyTrendSection
        isLoading={trends.isLoading}
        data={trends.monthlyTrendWithAvg}
        soFar={trends.monthSoFar}
        peakIncome={trends.peakIncome}
        peakExpenses={trends.peakExpenses}
        peakSavings={trends.peakSavings}
        rollingAvgMonths={trends.rollingAvgMonths}
      />
      <SavingsRateSection
        isLoading={trends.isLoading}
        months={trends.chartData}
        data={trends.dailySavingsData}
        savingsGoalPercent={trends.savingsGoalPercent}
      />
      <MonthlyBreakdownTable
        isLoading={trends.isLoading}
        chartData={trends.chartData}
      />
      <CashFlowForecast />
    </PageContainer>
  )
}
