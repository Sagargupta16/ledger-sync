import { Receipt, Upload } from 'lucide-react'
import { motion } from 'motion/react'

import EmptyState from '@/components/shared/EmptyState'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { HeaderLink, PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { ROUTES } from '@/constants'
import { staggerContainer } from '@/constants/animations'

import FilingCalendar from './components/FilingCalendar'
import MultiYearProjectionTable from './components/MultiYearProjectionTable'
import TaxEstimateBasis from './components/TaxEstimateBasis'
import TaxOverviewSections from './components/TaxOverviewSections'
import TaxPageActions from './components/TaxPageActions'
import TaxRegimeComparisonSection from './components/TaxRegimeComparisonSection'
import TaxSavingSuggestions from './components/TaxSavingSuggestions'
import TaxYearChart from './components/TaxYearChart'
import { useTaxPlanning } from './useTaxPlanning'

export default function TaxPlanningPage() {
  const planning = useTaxPlanning()
  const hasResolvedData = !planning.isLoading && !planning.isError

  // The GST link does not depend on the failed queries, so it stays on error.
  const gstLink = (
    <HeaderLink to={ROUTES.GST_ANALYSIS} icon={Receipt} label="View GST" title="View Indirect Tax (GST) analysis" phoneOnly />
  )

  if (planning.isError) {
    return (
      <PageErrorState
        title="Income Tax"
        subtitle="Estimate your tax liability"
        message="We couldn't load the transactions and preferences needed for this estimate."
        onRetry={planning.retry}
      >
        <div className="flex flex-col gap-3 border-b border-[var(--hairline-1)] pb-4 lg:flex-row lg:items-center lg:justify-between">
          {gstLink}
        </div>
      </PageErrorState>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Income Tax"
        subtitle={
          hasResolvedData
            ? `Estimate your tax liability -- ${planning.regimeLabel}`
            : 'Estimate your tax liability'
        }
        action={gstLink}
      />

      {hasResolvedData && (
        <StickyToolbar inline label="Fiscal year and regime">
          <TaxPageActions
            isNewRegime={planning.isNewRegime}
            setRegimeOverride={planning.setRegimeOverride}
            newRegimeAvailable={planning.newRegimeAvailable}
            isCurrentFY={planning.isCurrentFY}
            showProjection={planning.showProjection}
            setShowProjection={planning.setShowProjection}
            selectedFY={planning.effectiveFY}
            canGoBack={planning.canGoBack}
            canGoForward={planning.canGoForward}
            goToPreviousFY={planning.goToPreviousFY}
            goToNextFY={planning.goToNextFY}
            hasSalaryData={planning.hasSalaryData}
          />
        </StickyToolbar>
      )}

      {hasResolvedData && planning.refreshFailed && <RefreshFailedNotice onRetry={planning.retry} />}

      {planning.isLoading && <PageSkeleton />}

      {hasResolvedData && planning.fyList.length === 0 && (
        <EmptyState
          icon={Upload}
          title="No transactions to estimate"
          description="Upload a statement to calculate taxable income, deductions, and projected liability."
          actionLabel="Upload transactions"
          actionHref={ROUTES.UPLOAD}
        />
      )}

      {hasResolvedData && planning.fyList.length > 0 && (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="space-y-tile"
        >
          <TaxEstimateBasis planning={planning} />
          <TaxOverviewSections planning={planning} />
          <FilingCalendar planning={planning} />
          <TaxSavingSuggestions planning={planning} />
          <TaxYearChart planning={planning} />
          <TaxRegimeComparisonSection planning={planning} />
          {planning.hasSalaryData && planning.multiYearProjections.length > 1 && (
            <MultiYearProjectionTable projections={planning.multiYearProjections} />
          )}
        </motion.div>
      )}
    </PageContainer>
  )
}
