import { Info, Landmark } from 'lucide-react'
import { motion } from 'motion/react'

import EmptyState from '@/components/shared/EmptyState'
import LoadingSkeleton from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { HeaderLink, PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { ROUTES } from '@/constants'
import { staggerContainer } from '@/constants/animations'

import FYNavigator from './components/FYNavigator'
import GSTCategoryTable from './components/GSTCategoryTable'
import GSTCharts from './components/GSTCharts'
import GSTSummaryCards from './components/GSTSummaryCards'
import { useGSTAnalysis } from './useGSTAnalysis'

function GSTAnalysisSkeleton() {
  return (
    <output aria-busy="true" className="block space-y-tile">
      <span className="sr-only">Loading GST analysis</span>
      <div className="grid grid-cols-2 gap-tile sm:grid-cols-3">
        {['gst-total', 'gst-rate', 'gst-category'].map((key) => (
          <div
            key={key}
            className={
              key === 'gst-category'
                ? 'ledger-panel col-span-2 min-w-0 space-y-3 p-panel sm:col-span-1'
                : 'ledger-panel min-w-0 space-y-3 p-panel'
            }
          >
            <LoadingSkeleton className="h-3 w-20 max-w-full" />
            <LoadingSkeleton className="h-7 w-28 max-w-full" />
            <LoadingSkeleton className="h-3 w-16 max-w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-tile lg:grid-cols-2">
        <div className="ledger-panel p-panel">
          <LoadingSkeleton className="mb-4 h-5 w-40 max-w-full" />
          <LoadingSkeleton className="h-64 w-full" />
        </div>
        <div className="ledger-panel p-panel">
          <LoadingSkeleton className="mb-4 h-5 w-40 max-w-full" />
          <LoadingSkeleton className="h-64 w-full" />
        </div>
      </div>
    </output>
  )
}

export default function GSTAnalysisPage() {
  const analysis = useGSTAnalysis()

  // Navigation, the Income Tax link and the estimate disclaimer do not depend
  // on the failed queries, so they stay on error.
  const fyNavigator = analysis.allFYs.length > 0 && (
    <FYNavigator
      fiscalYears={analysis.allFYs}
      selectedFY={analysis.effectiveFY}
      onSelect={analysis.setSelectedFY}
    />
  )
  const incomeTaxLink = (
    <HeaderLink to={ROUTES.TAX_PLANNING} icon={Landmark} label="View Income Tax" title="View Income Tax planning" phoneOnly />
  )
  const disclaimer = (
    <details className="rounded-lg border border-app-orange/20 bg-app-orange/5 text-sm text-muted-foreground">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]">
        <Info className="size-4 shrink-0 text-app-orange" aria-hidden="true" />
        <strong className="text-foreground">Estimates only, not for filing.</strong>
        <span className="ml-auto text-xs text-app-orange">How this works</span>
      </summary>
      <p className="border-t border-app-orange/15 px-4 py-3 leading-6">
        Bank statements do not itemize GST, so Ledger Sync applies typical category slab rates
        to inclusive-of-tax spending. Use these figures for awareness of indirect tax paid.
      </p>
    </details>
  )

  if (analysis.isError) {
    return (
      <PageErrorState
        title="Indirect Tax (GST)"
        subtitle="Estimated GST paid on your expenses"
        message="We couldn't load the transactions and preferences needed for this estimate."
        onRetry={analysis.retry}
        className="space-y-tile"
      >
        <div className="flex flex-col gap-3 border-b border-[var(--hairline-1)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          {fyNavigator}
          {incomeTaxLink}
        </div>
        {disclaimer}
      </PageErrorState>
    )
  }

  return (
    <PageContainer className="space-y-tile">
      <PageHeader
        title="Indirect Tax (GST)"
        subtitle="Estimated GST paid on your expenses"
        action={incomeTaxLink}
      />

      {fyNavigator && <StickyToolbar inline label="Fiscal year">{fyNavigator}</StickyToolbar>}

      {analysis.refreshFailed && <RefreshFailedNotice onRetry={analysis.retry} />}

      {disclaimer}

      {analysis.isLoading && <GSTAnalysisSkeleton />}

      {!analysis.isLoading && !analysis.isError && !analysis.hasData && (
        <EmptyState
          title="No expenses in this fiscal year"
          description="Upload transactions or choose another fiscal year to estimate GST."
          actionLabel="Upload transactions"
          actionHref={ROUTES.UPLOAD}
        />
      )}

      {!analysis.isLoading && !analysis.isError && analysis.hasData && analysis.gstData && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-tile"
        >
          <GSTSummaryCards data={analysis.gstData} />
          <GSTCharts data={analysis.gstData} taxableSlabs={analysis.taxableSlabs} />
          <GSTCategoryTable data={analysis.gstData} />
        </motion.div>
      )}
    </PageContainer>
  )
}
