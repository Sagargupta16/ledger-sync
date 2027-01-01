import { useMemo, useState } from 'react'

import { motion } from 'motion/react'
import { Flame } from 'lucide-react'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import EmptyState from '@/components/shared/EmptyState'
import PageErrorState from '@/components/shared/PageErrorState'
import { PageContainer, PageHeader } from '@/components/ui'
import { useMonthlyAggregation } from '@/hooks/api/useAnalytics'
import { useEarningStartEvidence } from '@/hooks/api/useCalculations'
import { usePreferences } from '@/hooks/api/usePreferences'
import { formatMonthKey } from '@/lib/dateUtils'
import { resolveEarningStart } from '@/lib/finance/analysisPeriod'
import { measureFIREInputs } from '@/lib/fireCalculator'
import { blockingError, refreshFailed, retryFailed } from '@/lib/queryStatus'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { staggerContainer } from '@/constants/animations'

import CalculatorTabs, { type CalculatorTab } from './components/CalculatorTabs'
import FirePanel from './components/FirePanel'
import MonteCarloPanel from './components/MonteCarloPanel'
import RetirementPanel from './components/RetirementPanel'
import { useFireAssumptions, useRetirementAssumptions } from './useFireCalculator'
import { useMonteCarloSession } from './useMonteCarloPlan'

const TITLE = 'FIRE Calculator'
const SUBTITLE = 'Plan your financial independence using your actual spending data'

export default function FIRECalculatorPage() {
  const monthlyQuery = useMonthlyAggregation()
  const preferencesQuery = usePreferences()
  const monthlyData = monthlyQuery.data
  const savedStart = preferencesQuery.data?.earning_start_date
  // The saved employment start, else the first salary-like income day.
  const evidenceQuery = useEarningStartEvidence(
    preferencesQuery.isSuccess && resolveEarningStart(savedStart, []).source !== 'saved',
  )
  const evidence = evidenceQuery.data
  const queries = [monthlyQuery, preferencesQuery, evidenceQuery] as const
  const isLoading = queries.some((query) => query.isLoading)
  const hasError = blockingError(queries)
  const [activeTab, setActiveTab] = useState<CalculatorTab>('fire')

  const autoValues = useMemo(() => measureFIREInputs(
    monthlyData ?? {},
    resolveEarningStart(savedStart, (evidence ?? []).map((row) => ({ ...row, type: 'Income' }))).date,
  ), [monthlyData, savedStart, evidence])

  // Every tab's state lives here, so switching tabs keeps each one's edits and
  // results. The Monte Carlo balances load in its panel, once that tab opens.
  const fire = useFireAssumptions(autoValues)
  const retirement = useRetirementAssumptions(autoValues, fire.swr)
  const monteCarlo = useMonteCarloSession()

  const retryFire = () => {
    void retryFailed(queries)
  }

  if (hasError) return <PageErrorState title={TITLE} subtitle={SUBTITLE} onRetry={retryFire} />

  if (isLoading) return <PageSkeleton />

  const hasData = autoValues.annualExpenses > 0
  const { months } = autoValues
  const basis = months.length > 0
    ? `Based on your average month since ${formatMonthKey(months[0])}`
    : 'Based on this month so far'
  return (
    <PageContainer>
      <PageHeader
        title={TITLE}
        subtitle={SUBTITLE}
        note={hasData ? basis : undefined}
        // Only render the tablist when the panels it controls exist (no-data
        // shows an EmptyState instead, so aria-controls would dangle).
        action={hasData ? <CalculatorTabs active={activeTab} onChange={setActiveTab} /> : undefined}
      />
      {refreshFailed(queries) && <RefreshFailedNotice onRetry={retryFire} />}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
        className="space-y-tile"
      >
        {hasData ? ({
          fire: <FirePanel fire={fire} />,
          retirement: <RetirementPanel retirement={retirement} />,
          montecarlo: <MonteCarloPanel session={monteCarlo} measured={autoValues} />,
        }[activeTab]) : (
          <EmptyState
            variant="card"
            icon={Flame}
            title="No spending data yet"
            description="FIRE and retirement targets are derived from your actual income and expenses. Upload a bank statement to see your numbers."
            actionLabel="Upload transactions"
            actionHref="/upload"
          />
        )}
      </motion.div>
    </PageContainer>
  )
}
