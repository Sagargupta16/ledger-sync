import {
  TrendingUp,
  Calendar,
  Target,
  CheckCircle,
  Clock,
} from 'lucide-react'
import { formatCurrencyCompact } from '@/lib/formatters'
import { parseLocalDate } from '@/lib/dateUtils'
import { formatMonthYear } from '../helpers'
import type { GoalProjection } from '../types'

function monthCount(months: number): string {
  const rounded = Math.round(months)
  return `${rounded} ${rounded === 1 ? 'month' : 'months'}`
}

export default function GoalProjections({
  goal,
  projection,
  avgMonthlySavings,
}: Readonly<{
  goal: { target_date: string | null }
  projection: GoalProjection
  avgMonthlySavings: number | null
}>) {
  return (
    <div className="mt-4 space-y-1.5">
      {avgMonthlySavings != null && avgMonthlySavings > 0 && projection.projectedDate && (
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <TrendingUp className="w-3.5 h-3.5 flex-shrink-0 text-app-blue" />
          <span>
            At {formatCurrencyCompact(avgMonthlySavings)}/mo savings{' '}
            {projection.status === 'achieved' ? (
              <span className="font-medium text-app-green">
                Goal achieved!
              </span>
            ) : (
              <>
                &#8594; {formatMonthYear(projection.projectedDate)}
              </>
            )}
          </span>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-app-teal" />
        <span>
          Target: {goal.target_date ? formatMonthYear(parseLocalDate(goal.target_date)) : 'No deadline'}
          {/*
            monthsRemaining is a WHOLE-month count, so a deadline days away is 0
            and no per-month figure is quoted for it (there isn't one). Say which
            near-term state it is instead of falling silent.
          */}
          {projection.deadlineState === 'scheduled' && (
            <span className="text-text-tertiary">
              {' '}({projection.monthsRemaining} {projection.monthsRemaining === 1 ? 'month' : 'months'} left)
            </span>
          )}
          {projection.deadlineState === 'due_soon' && (
            <span className="text-text-tertiary"> (due within a month)</span>
          )}
          {projection.deadlineState === 'past_due' && projection.status !== 'achieved' && (
            <span className="text-app-red"> (past due)</span>
          )}
        </span>
      </div>

      {projection.requiredMonthlySavings != null && projection.requiredMonthlySavings > 0 && (
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <Target className="w-3.5 h-3.5 flex-shrink-0 text-app-orange" />
          <span>
            Needs {formatCurrencyCompact(projection.requiredMonthlySavings)}/mo to reach target on time
          </span>
        </div>
      )}

      {/* Status Badge */}
      <div className="flex items-center gap-2 text-xs">
        {projection.status === 'achieved' ? (
          <CheckCircle className="w-3.5 h-3.5 flex-shrink-0 text-app-green" />
        ) : (
          <Clock className="w-3.5 h-3.5 flex-shrink-0" style={{ color: projection.statusColor }} />
        )}
        <span>
          <span className="font-medium" style={{ color: projection.statusColor }}>
            {projection.statusLabel}
          </span>
          {projection.deadlineState === 'scheduled' && projection.monthsDelta != null && projection.monthsDelta !== 0 && projection.status !== 'achieved' && projection.status !== 'no_data' && (
            <span className="text-text-tertiary">
              , {monthCount(Math.abs(projection.monthsDelta))} {projection.monthsDelta > 0 ? 'ahead' : 'behind'}
            </span>
          )}
        </span>
      </div>
    </div>
  )
}
