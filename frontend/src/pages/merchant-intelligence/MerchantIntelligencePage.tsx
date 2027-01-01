import { motion } from 'motion/react'
import { Store } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { CardGridSkeleton, ChartSkeleton, TableSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { ROUTES } from '@/constants'
import { SCROLL_FADE_UP } from '@/constants/animations'

import MerchantConcentration from './components/MerchantConcentration'
import MerchantFilters from './components/MerchantFilters'
import MerchantKpiGrid from './components/MerchantKpiGrid'
import MerchantTable from './components/MerchantTable'
import PayeeCurve from './components/PayeeCurve'
import { ROW_LIMIT, useMerchantIntel } from './useMerchantIntel'

const PAGE_TITLE = 'Merchant Intelligence'
const PAGE_SUBTITLE = 'Who you actually pay, from transaction notes rather than your categories'

export default function MerchantIntelligencePage() {
  const {
    isLoading,
    isError,
    refreshFailed,
    retry,
    isEmpty,
    isFilteredEmpty,
    rows,
    stats,
    kindCounts,
    kindFilter,
    setKindFilter,
    recurringOnly,
    setRecurringOnly,
    search,
    setSearch,
    spendByLabel,
    threshold,
    unclassifiedCount,
    atRowLimit,
  } = useMerchantIntel()

  const clearFilters = () => {
    setKindFilter('all')
    setRecurringOnly(false)
    setSearch('')
  }

  if (isError) {
    return (
      <PageErrorState
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
        message="We could not load your merchant rollup. Your transactions are unchanged."
        onRetry={retry}
      />
    )
  }

  if (isLoading) {
    return (
      <PageContainer>
        <PageHeader title={PAGE_TITLE} subtitle={PAGE_SUBTITLE} />
        <CardGridSkeleton count={5} cols="grid-cols-2 lg:grid-cols-5" />
        <ChartSkeleton height="h-80" />
        <TableSkeleton rows={8} />
      </PageContainer>
    )
  }

  if (isEmpty) {
    return (
      <PageContainer>
        <PageHeader title={PAGE_TITLE} subtitle={PAGE_SUBTITLE} />
        <EmptyState
          icon={Store}
          title="No payees to show yet"
          description="Payees are extracted from the note on each expense. Either no statements are uploaded yet, or their notes carry no payee text. Upload a statement that keeps its narration column, then re-run the analytics refresh."
          actionHref={ROUTES.UPLOAD}
          actionLabel="Upload statements"
          variant="card"
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader title={PAGE_TITLE} subtitle={PAGE_SUBTITLE} />

      <StickyToolbar label="Payee filters">
        <MerchantFilters
          kindFilter={kindFilter}
          onKindFilterChange={setKindFilter}
          kindCounts={kindCounts}
          recurringOnly={recurringOnly}
          onRecurringOnlyChange={setRecurringOnly}
          search={search}
          onSearchChange={setSearch}
        />
      </StickyToolbar>

      {refreshFailed && <RefreshFailedNotice onRetry={retry} />}

      <MerchantKpiGrid stats={stats} isLoading={false} threshold={threshold} noMatch={isFilteredEmpty} />

      {isFilteredEmpty ? (
        <EmptyState
          icon={Store}
          title="No payees match these filters"
          description="Clear the filters to see the full payee list."
          actionLabel="Clear filters"
          onAction={clearFilters}
          variant="card"
        />
      ) : (
        <>
          <div className="grid gap-tile xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <motion.div {...SCROLL_FADE_UP} className="min-w-0">
              <PayeeCurve spendByLabel={spendByLabel} threshold={threshold} />
            </motion.div>
            <motion.div {...SCROLL_FADE_UP} className="min-w-0">
              <MerchantConcentration rows={rows} stats={stats} />
            </motion.div>
          </div>

          <motion.div {...SCROLL_FADE_UP}>
            <MerchantTable rows={rows} trackedSpend={stats.trackedSpend} />
          </motion.div>
        </>
      )}

      {/* Honesty footer. Every number above is scoped to what the rollup can
          see, and saying so is cheaper than a user discovering it later. */}
      <div className="space-y-1 text-[11px] leading-4 text-text-tertiary">
        <p>
          Payees come from expense notes only. Transfers and income are excluded, and any expense
          whose note is blank or a placeholder such as &quot;Unknown&quot; is dropped, so tracked
          spend here is deliberately less than total expenses. A payee paid only once is not rolled up,
          so Biggest Payee is the largest repeat payee.
        </p>
        <p>
          A label tagged &quot;brand&quot; is a recognised payee. A label tagged &quot;note&quot; is
          the raw narration, which describes what was bought rather than who was paid.
        </p>
        {unclassifiedCount > 0 && (
          <p>
            {unclassifiedCount} {unclassifiedCount === 1 ? 'payee is' : 'payees are'} unclassified
            because this rollup predates payee classification.
            Re-running an upload refreshes it.
          </p>
        )}
        {atRowLimit && (
          <p>
            Showing the top {ROW_LIMIT} payees by spend, which is the endpoint&apos;s maximum. A longer tail
            exists beyond that.
          </p>
        )}
      </div>
    </PageContainer>
  )
}
