import { useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { expenseDailySeriesOptions } from '@/components/analytics/categoryDailySeriesQueries'
import { CHART_COLORS } from '@/constants/chartColors'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import type { Granularity } from '@/lib/chartPeriodUtils'
import { buildMonthGrid, buildTrendLines, monthGridRows } from '@/components/analytics/categoryTrendModel'
import MonthGridHeatmap from '@/components/analytics/MonthGridHeatmap'
import TrendViewSwitch, { type TrendView } from '@/components/analytics/TrendViewSwitch'
import TimeSeriesLineChart from '@/components/analytics/TimeSeriesLineChart'
import {
  GRANULARITY_OPTIONS,
  TOTAL_MODE_OPTIONS,
} from '@/components/analytics/timeSeriesControls'
import ErrorState from '@/components/shared/ErrorState'
import LoadingSkeleton, { SkeletonStatus } from '@/components/shared/LoadingSkeleton'
import { Button, Select } from '@/components/ui'
import { exportChartAsCsv } from '@/lib/exportCsv'
import { formatCurrency, getActiveLocale } from '@/lib/formatters'

const SERIES_COLOR_COUNT = 6

interface MultiCategoryTimeAnalysisProps {
  readonly dateRange?: { readonly start_date?: string; readonly end_date?: string }
  /** Where in the card header the view switch and export go. */
  readonly controlsSlot: HTMLElement | null
}

export default function MultiCategoryTimeAnalysis({ dateRange, controlsSlot }: MultiCategoryTimeAnalysisProps) {
  const [view, setView] = useState<TrendView>('heatmap')
  // Default to per-period (non-cumulative) so the chart shows WHEN spending
  // happened; cumulative fans upward and hides the timing. Toggle still available.
  const [cumulative, setCumulative] = useState(false)
  const [granularityOverride, setGranularityOverride] = useState<Granularity | 'auto'>('auto')
  // Sliced per theme: a module-level slice copied the load-time hex and froze it.
  const chartColors = usePaletteSnapshot(CHART_COLORS)
  const seriesColors = useMemo(() => chartColors.slice(0, SERIES_COLOR_COUNT), [chartColors])

  // Daily per-category sums, aggregated server-side (date-range applied in SQL).
  // The client keeps its own day/week/month bucketing so the ISO-week + label
  // logic is unchanged -- we just feed it daily rows instead of the full ledger.
  // The Expense Analysis page reads the same factory for a newly selected
  // window, so by the time this section receives it the series is cached.
  const { data: series, isLoading, isError, refetch } = useQuery(expenseDailySeriesOptions(dateRange))

  const rows = useMemo(
    () => (series?.data ?? []).map(({ date, category, amount }) => ({ date, name: category, amount })),
    [series],
  )
  const grid = useMemo(() => buildMonthGrid(rows), [rows])
  const { chartData, names, granularity } = useMemo(
    () => buildTrendLines(rows, { granularity: granularityOverride, cumulative, foldRest: false }),
    [rows, granularityOverride, cumulative],
  )
  // One month draws as ranked bars whatever the switch says, so it is not offered.
  const oneMonth = grid.months.length === 1
  const showLines = view === 'lines' && !oneMonth
  const periodTotal = grid.rows.reduce((sum, row) => sum + row.total, 0)

  const handleExport = () => {
    if (showLines) exportChartAsCsv('multi-category-analysis.csv', names, chartData)
    else exportChartAsCsv('multi-category-analysis.csv', grid.rows.map((row) => row.name), monthGridRows(grid))
  }

  if (isLoading) {
    return (
      <SkeletonStatus>
        <LoadingSkeleton className="h-80 w-full" />
      </SkeletonStatus>
    )
  }

  if (isError) {
    return (
      <ErrorState
        variant="compact"
        title="Unable to load category trends"
        message="Your spending history couldn't be loaded. Try again to see the category comparison."
        onRetry={() => { void refetch() }}
      />
    )
  }

  return (
    <div className="space-y-tile">
      {controlsSlot && createPortal(
        <>
          {!oneMonth && <TrendViewSwitch view={view} onChange={setView} />}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExport}
            disabled={chartData.length === 0}
            type="button"
            title="Export chart"
            aria-label="Export chart as CSV"
            className="shrink-0 p-0"
          >
            <Download className="size-4" aria-hidden="true" />
          </Button>
        </>,
        controlsSlot,
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {(series?.transaction_count ?? 0).toLocaleString(getActiveLocale())} expense transactions
          <span className="text-text-quaternary"> · </span>
          <span className="tabular-nums">{formatCurrency(periodTotal)} total</span>
          <span className="text-text-quaternary"> · </span>
          <span className="text-text-tertiary">
            {showLines ? `by ${granularity}` : 'by month'}
          </span>
        </p>
        {showLines && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Granularity */}
            <Select
              value={granularityOverride}
              onChange={(e) => setGranularityOverride(e.target.value as Granularity | 'auto')}
              options={GRANULARITY_OPTIONS}
              aria-label="Time granularity"
            />

            {/* Cumulative Toggle */}
            <Select
              value={cumulative ? 'cumulative' : 'regular'}
              onChange={(e) => setCumulative(e.target.value === 'cumulative')}
              options={TOTAL_MODE_OPTIONS}
              aria-label="Cumulative or regular totals"
            />
          </div>
        )}
      </div>

      {/* Chart */}
      {showLines ? (
        <TimeSeriesLineChart
          chartData={chartData}
          seriesKeys={names}
          colors={seriesColors}
          legendTotals={!cumulative}
          ariaLabel="Line chart of spending over time for the top expense categories"
        />
      ) : (
        <MonthGridHeatmap
          grid={grid}
          rowNoun="Category"
          ariaLabel="Spending by month for every expense category"
        />
      )}
    </div>
  )
}
