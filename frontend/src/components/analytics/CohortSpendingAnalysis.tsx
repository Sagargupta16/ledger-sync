import { useMemo, useState, type ReactNode } from 'react'

import { motion } from 'motion/react'
import { TrendingUp } from 'lucide-react'
import { useCohortSpending } from '@/hooks/api/useAnalyticsV2'
import { rawColors } from '@/constants/colors'
import StandardBarChart from '@/components/analytics/StandardBarChart'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import ErrorState from '@/components/shared/ErrorState'
import LoadingSkeleton from '@/components/shared/LoadingSkeleton'
import { medianOf } from '@/lib/distribution'
import { formatCurrencyShort, formatPercent } from '@/lib/formatters'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type ViewMode = 'day-of-week' | 'day-of-month' | 'monthly'

interface BarDatum {
  name: string
  avg: number
}

/**
 * Spending Patterns -- average spending bucketed by day-of-week,
 * day-of-month, or month-of-year. Three views share the same bar chart;
 * an insight strip below the chart calls out the highest/lowest bucket
 * with the absolute amount so users get a takeaway without hovering.
 *
 * SCOPE: whole-ledger, always. This reads the `cohort_spending` rollup, which
 * stores one row per (user, dimension, bucket) with the divisor already baked
 * in -- there is no date column to slice and `GET /api/analytics/v2/cohort-
 * spending` accepts no date parameters, so a window simply cannot be applied
 * here. The card sits on a page whose time filter narrows every other panel,
 * and on the real ledger (7,338 rows, 6,961 after the rollup's own
 * `is_deleted IS false` filter) the gap inverts the ranking rather than merely
 * rescaling it: all-time the peak day is Sunday at ~2,286/day, but inside
 * FY2024-25 alone Tuesday climbs to ~8,051 and takes the top slot while Sunday
 * sits at ~2,754. The month-of-year runner-up flips the same way -- July
 * all-time, January for FY2024-25. So the scope is stated in text the user
 * reads rather than left to be inferred from a number that silently answers a
 * different question. It takes no `dateRange` prop on purpose -- a prop that
 * only relabelled the card while the bars stayed all-time would be worse than
 * none (same call made for `TopMerchants`).
 */
export default function CohortSpendingAnalysis() {
  const { data: cohort, isLoading, isError, refetch } = useCohortSpending()
  const [view, setView] = useState<ViewMode>('day-of-week')

  // The backend pre-computes total / occurrence-correct divisor per bucket and
  // returns `avg` directly (day-of-week in JS Sun..Sat order, day-of-month
  // 1..31, month-of-year 1..12). The client just maps buckets to labels --
  // moving the date bucketing server-side also removed the timezone bug class.
  const dowData = useMemo<BarDatum[]>(() => {
    const byBucket = new Map((cohort?.day_of_week ?? []).map((b) => [b.bucket, b.avg]))
    return DAY_NAMES.map((name, i) => ({ name, avg: Math.round(byBucket.get(i) ?? 0) }))
  }, [cohort])

  const domData = useMemo<BarDatum[]>(() => {
    const byBucket = new Map((cohort?.day_of_month ?? []).map((b) => [b.bucket, b.avg]))
    return Array.from({ length: 31 }, (_, i) => ({
      name: String(i + 1),
      avg: Math.round(byBucket.get(i + 1) ?? 0),
    }))
  }, [cohort])

  const monthlyData = useMemo<BarDatum[]>(() => {
    const byBucket = new Map((cohort?.month_of_year ?? []).map((b) => [b.bucket, b.avg]))
    return MONTH_NAMES.map((name, i) => ({ name, avg: Math.round(byBucket.get(i + 1) ?? 0) }))
  }, [cohort])

  const dataByView: Record<ViewMode, BarDatum[]> = {
    'day-of-week': dowData,
    'day-of-month': domData,
    'monthly': monthlyData,
  }
  const currentData = dataByView[view]
  const hasData = currentData.some((d) => d.avg > 0)

  // Compute peak / dip insights for the active view so the user gets a
  // takeaway without having to hover.
  const insights = useMemo(() => {
    if (!hasData) return null
    const nonzero = currentData.filter((d) => d.avg > 0)
    if (nonzero.length === 0) return null
    const sorted = [...nonzero].sort((a, b) => b.avg - a.avg)
    const total = nonzero.reduce((sum, d) => sum + d.avg, 0)
    const mean = total / nonzero.length
    const peak = sorted[0]
    const peakDelta = mean > 0 ? (peak.avg - mean) / mean : 0
    return {
      peakName: peak.name,
      peakAmount: peak.avg,
      peakDelta,
      dipName: sorted.at(-1)?.name,
    }
  }, [currentData, hasData])

  const peakName = insights?.peakName
  // Significance framing: without a baseline a reader sees only how tall each bar
  // is, not which buckets are unusual. The MEDIAN over every bucket, while the
  // "% above avg" below is a MEAN over nonzero ones, so the two deliberately
  // differ (2.4x apart on the 31-date view for the real ledger) -- hence
  // "Typical ..." rather than a shared "average".
  const typical = medianOf(currentData.map((d) => d.avg))

  // Pending and failed reads replace only the chart body: the scope pill and
  // caption above stay unconditional, and neither state may pose as the
  // "No expense data" empty state.
  let unresolvedBody: ReactNode = null
  if (isLoading) {
    unresolvedBody = (
      <output aria-busy="true" className="block">
        <span className="sr-only">Loading spending patterns</span>
        <LoadingSkeleton className="h-[260px] w-full" />
      </output>
    )
  } else if (isError) {
    unresolvedBody = (
      <ErrorState
        variant="compact"
        title="Unable to load spending patterns"
        message="Your spending averages couldn't be loaded. Try again to see the pattern."
        onRetry={() => { void refetch() }}
      />
    )
  }

  return (
    <motion.div
      className="ledger-panel p-panel"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-panel-title text-foreground">Spending patterns</h3>
          {/* Scope pill, always visible. Sits ON the heading so the "All time"
              qualifier is read together with the title rather than after the
              bars have already been believed as period figures. */}
          <span className="rounded-full border border-border bg-[var(--overlay-2)] px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
            All time
          </span>
        </div>
        <div className="pill-group flex">
          {([
            ['day-of-week', 'By Day'],
            ['day-of-month', 'By Date'],
            ['monthly', 'Seasonal'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className="pill-option min-h-11 px-3 py-2 text-xs font-medium lg:pointer-fine:min-h-8 lg:pointer-fine:py-1"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-text-tertiary mb-4">
        {viewDescription(view)}
        {'. '}
        {/* The one sentence that keeps this card honest next to panels the page
            filter DOES narrow. Not a tooltip and not an icon: a reader comparing
            this peak against the filtered cards above has to be told, in prose,
            that the two cover different spans. */}
        <span className="text-text-secondary">
          Covers your full history regardless of the period selected above, because these averages
          need every occurrence of a {viewLabel(view, 'singular').toLowerCase()} to divide by.
        </span>
      </p>

      {unresolvedBody ?? (hasData ? (
        <>
          <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-5 border-t-2 border-dashed border-[var(--chart-reference-line-strong)]" aria-hidden="true" />
            Typical {viewLabel(view, 'singular').toLowerCase()}
            <span className="font-medium tabular-nums text-foreground">{formatCurrencyShort(typical)}</span>
          </p>
          {/* No role="img" wrapper -- it would enclose the chart's sr-only data
              table and ARIA presentational children would hide it again.
              `ariaLabel` labels the chart's own wrapper instead. */}
          <StandardBarChart
            data={currentData}
            dataKey="name"
            height={260}
            bars={[
              {
                key: 'avg',
                label: 'Avg Spending',
                color: rawColors.app.teal,
                fillOpacity: 0.7,
                barSize: view === 'day-of-month' ? 14 : 30,
              },
            ]}
            showLegend={false}
            ariaLabel={viewAriaLabel(view)}
            rowHeaderLabel={viewLabel(view, 'singular')}
            // Named in the line above the chart: on the plot its label sat inside the bars.
            referenceLines={[{ y: typical, variant: 'avg' }]}
          />
          {insights && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-4 grid grid-cols-1 border-t border-[var(--hairline-1)] sm:grid-cols-2"
            >
              <div className="flex items-start gap-2.5 py-3 sm:border-r sm:border-[var(--hairline-1)] sm:pr-4">
                <TrendingUp className="w-4 h-4 text-app-teal mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-text-quaternary font-semibold">
                    Peak {viewLabel(view, 'singular')}
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5 truncate">
                    <span className="text-app-teal">{peakName}</span>
                    <span className="text-text-tertiary text-xs font-normal">
                      {' '}· {formatCurrencyShort(insights.peakAmount)}
                      {insights.peakDelta > 0.05 && (
                        <> ({formatPercent(insights.peakDelta * 100, false, 0)} above avg)</>
                      )}
                    </span>
                  </p>
                </div>
              </div>
              <div className="border-t border-[var(--hairline-1)] py-3 sm:border-t-0 sm:pl-4">
                <p className="text-[10px] text-text-quaternary font-semibold">
                  Quietest {viewLabel(view, 'singular')}
                </p>
                <p className="text-sm font-semibold text-foreground mt-0.5 truncate">
                  {insights.dipName}
                </p>
              </div>
            </motion.div>
          )}
        </>
      ) : (
        <ChartEmptyState height={260} message="No expense data available" />
      ))}
    </motion.div>
  )
}

function viewDescription(view: ViewMode): string {
  if (view === 'day-of-week') return 'Average spending by day of the week'
  if (view === 'day-of-month') {
    return 'Average spending by day of the month (highlights payday spending spikes)'
  }
  return 'Average monthly spending across years (highlights festival season Oct-Dec)'
}

function viewLabel(view: ViewMode, form: 'singular' | 'plural'): string {
  if (view === 'day-of-week') return form === 'singular' ? 'Day' : 'Days'
  if (view === 'day-of-month') return form === 'singular' ? 'Date' : 'Dates'
  return form === 'singular' ? 'Month' : 'Months'
}

const VIEW_DIMENSION: Record<ViewMode, string> = {
  'day-of-week': 'day of the week',
  'day-of-month': 'day of the month',
  'monthly': 'month of the year',
}

/**
 * Chart accessible name. Carries the all-time scope too: the visible pill and
 * caption are the sighted reader's version of that caveat, so omitting it here
 * would leave a screen-reader user with the unqualified claim.
 */
function viewAriaLabel(view: ViewMode): string {
  return `Bar chart of average spending by ${VIEW_DIMENSION[view]}, covering all time regardless of the selected period`
}
