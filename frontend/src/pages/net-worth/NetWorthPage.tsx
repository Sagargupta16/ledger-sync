import { CreditCard, PiggyBank, TrendingUp } from 'lucide-react'

import { CreditCardHealth } from '@/components/analytics'
import AnalyticsTimeFilter from '@/components/shared/AnalyticsTimeFilter'
import MetricCard from '@/components/shared/MetricCard'
import PartialPeriodNotice from '@/components/shared/PartialPeriodNotice'
import ProgressBar from '@/components/shared/ProgressBar'
import Sparkline from '@/components/shared/Sparkline'
import { colors, rawColors } from '@/constants/colors'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import PageErrorState from '@/components/shared/PageErrorState'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { blockingError, refreshFailed, retryFailed } from '@/lib/queryStatus'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { useClosedAccounts } from '@/hooks/api/useAccountStatus'

import MilestonesPanel from './components/MilestonesPanel'
import { AccountCategoryTable } from './components/AccountCategoryTable'
import AssetSplit from './components/AssetSplit'
import { NetWorthTrendChart } from './components/NetWorthTrendChart'
import { useNetWorth } from './useNetWorth'

function accountLabel(count: number): string {
  return count === 1 ? 'account' : 'accounts'
}

export default function NetWorthPage() {
  const m = useNetWorth()
  const closedAccountsQuery = useClosedAccounts()
  const closedAccounts = closedAccountsQuery.data ?? []

  // Leverage = liabilities as a share of assets. Reuses the totals already
  // computed in the hook; clamps the assets-zero edge so we never divide by 0.
  const leveragePct = m.totalAssets > 0 ? (m.totalLiabilities / m.totalAssets) * 100 : 0
  const assetAccountSubtitle = m.assetAccountCount > 0
    ? `Across ${m.assetAccountCount} ${accountLabel(m.assetAccountCount)}`
    : undefined
  const liabilityAccountSubtitle = m.liabilityAccountCount > 0
    ? `${formatPercent(leveragePct)} of assets · ${m.liabilityAccountCount} ${accountLabel(m.liabilityAccountCount)}`
    : 'Debt-free'

  const blocked = m.isError || blockingError([closedAccountsQuery])
  const showRefreshNotice = m.refreshFailed || refreshFailed([closedAccountsQuery])
  const retryNetWorth = () => {
    m.retry()
    void retryFailed([closedAccountsQuery])
  }

  if (blocked) {
    return (
      <PageErrorState
        title="Net Worth"
        subtitle="Assets and liabilities from your transactions (book value, not live market prices)"
        onRetry={retryNetWorth}
      />
    )
  }

  if (m.isLoading || closedAccountsQuery.isLoading) return <PageSkeleton />

  return (
    <PageContainer className="space-y-tile">
      <PageHeader
        title="Net Worth"
        subtitle="Assets and liabilities from your transactions."
        note="Book value, not live market prices"
      />

      <StickyToolbar inline label="Time range">
        <AnalyticsTimeFilter {...m.timeFilterProps} />
      </StickyToolbar>

      {showRefreshNotice && <RefreshFailedNotice onRetry={retryNetWorth} />}

      {m.partialPeriod && (
        <PartialPeriodNotice
          label={m.partialPeriod.label}
          daysElapsed={m.partialPeriod.daysElapsed}
          daysTotal={m.partialPeriod.daysTotal}
          treatment="Balances and the trend line are current to today. The month-on-month badge, the sparkline and the growth rate behind the milestone ETAs compare completed months only."
        />
      )}

      <div className="grid grid-cols-2 gap-tile lg:grid-cols-3">
        <div className="col-span-2 lg:col-span-1 [&>*]:h-full">
          <MetricCard
            title="Net Worth"
            value={formatCurrency(m.netWorth)}
            icon={TrendingUp}
            color="blue"
            hero
            change={m.netWorthMoMChange}
            changeLabel={m.netWorthMoMLabel}
            subtitle="Assets less liabilities"
            trend={
              m.netWorthSparkline.length >= 2 ? (
                <Sparkline
                  data={m.netWorthSparkline}
                  color={rawColors.app.blue}
                  height={40}
                  showTooltip={false}
                  ariaLabel="Net worth trend"
                />
              ) : undefined
            }
            isLoading={m.isLoading}
          />
        </div>
        <MetricCard
          title="Total Assets"
          value={formatCurrency(m.totalAssets)}
          icon={PiggyBank}
          color="green"
          subtitle={assetAccountSubtitle}
          meter={m.totalAssets > 0 && <ProgressBar value={m.netWorth} max={m.totalAssets} color={colors.app.green} ariaLabel="Share of assets owned outright" />}
          isLoading={m.isLoading}
        />
        <MetricCard
          title="Total Liabilities"
          value={formatCurrency(m.totalLiabilities)}
          icon={CreditCard}
          color="red"
          subtitle={liabilityAccountSubtitle}
          meter={m.totalAssets > 0 && <ProgressBar value={m.totalLiabilities} max={m.totalAssets} color={colors.app.red} ariaLabel="Liabilities as a share of assets" />}
          isLoading={m.isLoading}
        />
      </div>

      <NetWorthTrendChart
        isLoading={m.isLoading}
        filteredNetWorthData={m.filteredNetWorthData}
        chartData={m.chartData}
        allCategories={m.allCategories}
        showStacked={m.showStacked}
        setShowStacked={m.setShowStacked}
        showProjection={m.showProjection}
        setShowProjection={m.setShowProjection}
        monthlyGrowth={m.monthlyGrowth}
        savingsGrowth={m.savingsGrowth}
        anchor={m.anchor}
        milestoneRows={m.milestoneRows}
      />

      {/* (Monthly Net Worth Change waterfall chart removed -- the Net
          Worth Trend already shows month-over-month direction; the
          waterfall added clutter without unique insight.) */}
      <section className="ledger-panel p-panel" aria-labelledby="net-worth-milestones-title">
        <div className="mb-4 flex items-center gap-2.5">
          <h2 id="net-worth-milestones-title" className="text-panel-title text-foreground">
            Net Worth Milestones
          </h2>
        </div>
        <MilestonesPanel
          rows={m.milestoneRows}
          currentNetWorth={m.currentNetWorth}
          anchorDate={m.anchor?.date ?? null}
          monthlyGrowth={m.monthlyGrowth}
          savingsGrowth={m.savingsGrowth}
        />
      </section>

      <section className="ledger-panel p-panel" aria-labelledby="asset-accounts-title">
        <h2 id="asset-accounts-title" className="mb-4 text-panel-title text-foreground">
          Assets (Positive Balances)
        </h2>
        <AssetSplit accounts={m.accounts} getAccountType={m.getAccountType} />
        <AccountCategoryTable
          accounts={m.accounts}
          filterFn={(b) => b > 0}
          total={m.totalAssets}
          balanceColorClass="text-app-green"
          barColor={colors.app.green}
          expandedCategories={m.expandedAssetCategories}
          onToggleCategory={(cat) => m.toggleCategory(m.setExpandedAssetCategories, cat)}
          getAccountType={m.getAccountType}
          closedAccounts={closedAccounts}
          emptyIcon={PiggyBank}
          emptyTitle="No asset accounts found"
          emptyDescription="Add transactions for accounts with positive balances to see your assets."
          isLoading={m.isLoading}
        />
      </section>

      <section className="ledger-panel p-panel" aria-labelledby="liability-accounts-title">
        <h2 id="liability-accounts-title" className="mb-4 text-panel-title text-foreground">
          Liabilities (Negative Balances)
        </h2>
        <AccountCategoryTable
          accounts={m.accounts}
          filterFn={(b) => b < 0}
          total={m.totalLiabilities}
          balanceColorClass="text-app-red"
          barColor={colors.app.red}
          expandedCategories={m.expandedLiabilityCategories}
          onToggleCategory={(cat) => m.toggleCategory(m.setExpandedLiabilityCategories, cat)}
          getAccountType={m.getAccountType}
          closedAccounts={closedAccounts}
          emptyIcon={CreditCard}
          emptyTitle="No liability accounts found"
          emptyDescription="You do not have liability accounts with negative balances."
          isLoading={m.isLoading}
        />
      </section>

      <CreditCardHealth />
    </PageContainer>
  )
}
