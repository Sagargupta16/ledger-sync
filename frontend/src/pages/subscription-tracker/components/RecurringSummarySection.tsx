import { PanelSkeleton } from '@/components/shared/LoadingSkeleton'

import type { RecurringSummary } from '../types'
import RecurringMix from './RecurringMix'

interface RecurringSummarySectionProps {
  readonly isLoading: boolean
  readonly summary: RecurringSummary
  readonly monthlyTransfers: number
}

export default function RecurringSummarySection({ isLoading, summary, monthlyTransfers }: RecurringSummarySectionProps) {
  if (isLoading) return <PanelSkeleton blockClassName="h-24" />
  if (summary.count === 0 && summary.pausedExpenseCount === 0) return null
  return <RecurringMix summary={summary} monthlyTransfers={monthlyTransfers} />
}
