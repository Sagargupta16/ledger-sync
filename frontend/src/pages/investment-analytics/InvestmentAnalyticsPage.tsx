import { TrendingUp } from 'lucide-react'

import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import CostBasisOnlyNotice from '@/components/shared/CostBasisOnlyNotice'
import EmptyState from '@/components/shared/EmptyState'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'

import { AccountsTable } from './components/AccountsTable'
import { AssetAllocationChart } from './components/AssetAllocationChart'
import { GrowthOverTimeChart } from './components/GrowthOverTimeChart'
import { MutualFundsSection } from './components/MutualFundsSection'
import { PortfolioMetrics } from './components/PortfolioMetrics'
import { useInvestmentAnalytics } from './useInvestmentAnalytics'

export default function InvestmentAnalyticsPage() {
  const m = useInvestmentAnalytics()

  if (m.isError) {
    return (
      <PageErrorState
        title="Investment Analytics"
        subtitle="Review cost-basis contributions, allocation, and investment activity"
        onRetry={m.retry}
      />
    )
  }

  if (m.isLoading) return <PageSkeleton />

  if (m.totalInvestmentValue === 0) {
    return (
      <PageContainer>
        <PageHeader
          title="Investment Analytics"
          subtitle="Review cost-basis contributions, allocation, and investment activity"
        />
        {m.refreshFailed && <RefreshFailedNotice onRetry={m.retry} />}
        <section className="ledger-panel" aria-label="Investment analytics setup">
          <EmptyState
            icon={TrendingUp}
            title="No investment accounts classified"
            description="Classify your accounts as Investments in Settings to track contribution value, allocation, and growth over time."
            actionLabel="Go to Settings"
            actionHref="/settings"
          />
        </section>
        <MutualFundsSection />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Investment Analytics"
        subtitle="Review cost-basis contributions, allocation, and investment activity"
        note="Cards and allocation are as of today. The time range changes the growth chart only."
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...m.timeFilterProps} />
      </StickyToolbar>

      {m.refreshFailed && <RefreshFailedNotice onRetry={m.retry} />}

      {/* portfolioData is already sorted by amount invested, descending. */}
      <PortfolioMetrics
        totalInvestmentValue={m.totalInvestmentValue}
        investmentAccountsCount={m.investmentAccounts.length}
        netInvestmentPL={m.netInvestmentPL}
        plPercent={m.plPercent}
        topHolding={m.portfolioData[0] ?? null}
        monthlyInvestmentTarget={m.monthlyInvestmentTarget}
        currentMonthInvestment={m.currentMonthInvestment}
        targetProgress={m.targetProgress}
        isLoading={m.isLoading}
      />

      <CostBasisOnlyNotice
        metricLabel="Portfolio return and XIRR"
        shownInstead="Every ledger figure here is cost basis: what you contributed, where it went, and when. Mutual funds imported from a CAS below show market value and XIRR."
      />

      <MutualFundsSection />

      <AssetAllocationChart isLoading={m.isLoading} assetAllocation={m.investmentTypeBreakdown} />

      <GrowthOverTimeChart isLoading={m.isLoading} filteredGrowthData={m.filteredGrowthData} />

      {m.portfolioData.length > 0 && (
        <AccountsTable
          portfolioData={m.portfolioData}
          totalAccountCount={m.totalInvestmentAccountCount}
        />
      )}
    </PageContainer>
  )
}
