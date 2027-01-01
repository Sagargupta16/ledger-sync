import { Upload } from 'lucide-react'

import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import EmptyState from '@/components/shared/EmptyState'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'

import { FlowSummaryCards } from './components/FlowSummaryCards'
import { SankeyChart } from './components/SankeyChart'
import { useIncomeExpenseFlow } from './useIncomeExpenseFlow'

const IncomeExpenseFlowPage = () => {
  const m = useIncomeExpenseFlow()

  if (m.isLoading) return <PageSkeleton />

  if (m.isError) {
    return (
      <PageErrorState
        title="Cash Flow"
        subtitle="Follow your income through tax, spending, and savings."
        onRetry={m.retry}
      />
    )
  }

  if (!m.hasTransactions) {
    return (
      <PageContainer>
        <PageHeader
          title="Cash Flow"
          subtitle="Follow your income through tax, spending, and savings."
        />
        <EmptyState
          icon={Upload}
          title="No transactions yet"
          description="Upload a bank statement to map income, expenses, tax, and savings."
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
        title="Cash Flow"
        subtitle="Follow your income through tax, spending, and savings."
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...m.timeFilterProps} />
      </StickyToolbar>

      {m.refreshFailed && <RefreshFailedNotice onRetry={m.retry} />}

      {m.partialPeriod && (
        <PartialPeriodNotice
          label={m.partialPeriod.label}
          daysElapsed={m.partialPeriod.daysElapsed}
          daysTotal={m.partialPeriod.daysTotal}
          treatment="The flow covers the days so far, so income not yet received can make this month look like a deficit."
        />
      )}

      <FlowSummaryCards
        totalIncome={m.totalIncome}
        totalExpense={m.totalExpense}
        netSavings={m.netSavings}
        savingsRate={m.savingsRate}
      />

      <SankeyChart
        isLoading={m.isLoading}
        isMobile={m.isMobile}
        view={m.view}
        drillPath={m.drillPath}
        drillDirection={m.drillDirection}
        zoomOrigin={m.zoomOrigin}
        drillTo={m.drillTo}
        drillInto={m.drillInto}
        drillBack={m.drillBack}
        topIncome={m.topIncome}
        topExpense={m.topExpense}
        totalIncome={m.totalIncome}
        totalExpense={m.totalExpense}
        totalTax={m.totalTax}
        netSavings={m.netSavings}
        currentFY={m.currentFY}
      />
    </PageContainer>
  )
}

export default IncomeExpenseFlowPage
