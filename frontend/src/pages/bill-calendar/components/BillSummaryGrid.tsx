import { Clock, Hash, IndianRupee } from 'lucide-react'

import { CardGridSkeleton } from '@/components/shared/LoadingSkeleton'
import SummaryCard from '@/components/shared/SummaryCard'
import { formatCurrency } from '@/lib/formatters'

import type { useBillCalendar } from '../useBillCalendar'

type BillSummary = ReturnType<typeof useBillCalendar>['summary']

interface BillSummaryGridProps {
  readonly summary: BillSummary
  readonly isLoading: boolean
  /** "This Month", or the month the calendar is showing. */
  readonly monthLabel: string
}

export default function BillSummaryGrid({
  summary,
  isLoading,
  monthLabel,
}: BillSummaryGridProps) {
  if (isLoading) {
    return <CardGridSkeleton count={3} cols="grid-cols-1 sm:grid-cols-3" />
  }

  const nextBill = summary.nextBill
  const daysUntil = summary.nextBillDaysUntil
  let nextBillLabel = 'Next bill'
  if (nextBill && daysUntil !== null) {
    let when = `in ${daysUntil} days`
    if (daysUntil <= 0) when = 'today'
    else if (daysUntil === 1) when = 'tomorrow'
    const others = summary.nextBillOthers > 0 ? ` + ${summary.nextBillOthers} more` : ''
    nextBillLabel = `Next bill ${when}: ${nextBill.name}${others}`
  }

  return (
    <div className="grid grid-cols-2 gap-tile sm:grid-cols-3">
      <SummaryCard
        icon={IndianRupee}
        label={`Total Due ${monthLabel}`}
        value={formatCurrency(summary.totalDue)}
        colorClass="text-app-red"
        bgClass="bg-app-red/20"
        tone="ink"
        delay={0}
      />
      <SummaryCard
        icon={Hash}
        label={`Bills ${monthLabel}`}
        value={String(summary.billCount)}
        colorClass="text-app-blue"
        bgClass="bg-app-blue/20"
        delay={0.04}
      />
      <div className="col-span-2 sm:col-span-1">
        <SummaryCard
          icon={Clock}
          label={nextBillLabel}
          value={nextBill ? formatCurrency(nextBill.amount) : 'None upcoming'}
          colorClass="text-app-orange"
          bgClass="bg-app-orange/20"
          delay={0.08}
        />
      </div>
    </div>
  )
}
