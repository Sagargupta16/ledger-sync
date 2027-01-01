import { useMemo } from 'react'

import { motion } from 'motion/react'

import ChartEmptyState from '@/components/shared/ChartEmptyState'
import { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import { formatMonthKey } from '@/lib/dateUtils'
import { formatDate, formatPercent } from '@/lib/formatters'
import { SCROLL_FADE_UP } from '@/constants/animations'

import { buildSavingsRateRows } from '../savingsRateRows'
import type { MonthlyTrendRow } from '../types'
import type { useTrendsForecasts } from '../useTrendsForecasts'
import SavingsRateChart from './SavingsRateChart'

interface SavingsRateSectionProps {
  readonly isLoading: boolean
  /** Completed months, each with its own rate. */
  readonly months: readonly MonthlyTrendRow[]
  /** The running rate by day, up to today. */
  readonly data: ReturnType<typeof useTrendsForecasts>['dailySavingsData']
  readonly savingsGoalPercent: number
  /** Why the period is empty when the ledger is not. */
  readonly periodNote?: string
}

export default function SavingsRateSection({
  isLoading,
  months,
  data,
  savingsGoalPercent,
  periodNote,
}: SavingsRateSectionProps) {
  const rows = useMemo(() => buildSavingsRateRows(months, data), [months, data])
  const latest = data.at(-1)
  // The headline runs to today, the line to the last completed month: when they differ, say where the line ends.
  const lineEnd = rows.at(-1)
  const inProgress = latest !== undefined && lineEnd !== undefined && lineEnd.running !== null
    && latest.date.slice(0, 7) > lineEnd.month

  return (
    <motion.section
      {...SCROLL_FADE_UP}
      className="ledger-panel min-w-0 p-panel"
      aria-labelledby="savings-rate-trend-title"
    >
      <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-xl">
          <h2 id="savings-rate-trend-title" className="text-panel-title text-foreground">
            Savings Rate Trend
          </h2>
          {/*
            Two different readings share the plot: each bar is one month's own
            rate, the line includes income and spending from the start of the
            selected range through that month.
          */}
          <p className="mt-1 text-xs text-muted-foreground">
            % of income saved in each completed month; the line is the running % from the start of the range
          </p>
        </div>
        {!isLoading && latest && (
          <dl className="shrink-0 sm:text-right">
            <dt className="text-xs text-muted-foreground">Latest cumulative rate</dt>
            <dd className={`mt-1 text-3xl font-semibold tabular-nums ${latest.savingsRate < 0 ? 'text-app-red' : 'text-foreground'}`}>
              {formatPercent(latest.savingsRate)}
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">
              {formatDate(latest.date, { month: 'short', day: 'numeric', year: 'numeric' })}
              {inProgress && ', month in progress included'}
            </dd>
            {inProgress && lineEnd.running !== null && (
              <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                {formatPercent(lineEnd.running)} at the end of {formatMonthKey(lineEnd.month)}, where the line stops
              </dd>
            )}
          </dl>
        )}
      </div>

      {isLoading && <ChartSkeleton height="h-64" />}
      {!isLoading && rows.length > 0 && <SavingsRateChart rows={rows} savingsGoalPercent={savingsGoalPercent} />}
      {!isLoading && rows.length === 0 && (
        <ChartEmptyState height={250} message={latest ? 'Monthly bars start once a month is complete' : periodNote} />
      )}
    </motion.section>
  )
}
