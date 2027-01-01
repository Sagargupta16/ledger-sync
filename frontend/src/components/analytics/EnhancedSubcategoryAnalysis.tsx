import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Download } from 'lucide-react'
import { useCategoryBreakdown } from '@/hooks/api/useAnalytics'
import {
  DEFAULT_SUBCATEGORY_FOCUS,
  expenseCategoryDailySeriesOptions,
} from '@/components/analytics/categoryDailySeriesQueries'
import { CHART_COLORS_WARM } from '@/constants/chartColors'
import { granularityAdverb, type Granularity } from '@/lib/chartPeriodUtils'
import { buildMonthGrid, buildTrendLines, monthGridRows } from '@/components/analytics/categoryTrendModel'
import MonthGridHeatmap from '@/components/analytics/MonthGridHeatmap'
import TrendViewSwitch, { type TrendView } from '@/components/analytics/TrendViewSwitch'
import TimeSeriesLineChart from '@/components/analytics/TimeSeriesLineChart'
import {
  GRANULARITY_OPTIONS,
  TOTAL_MODE_OPTIONS,
} from '@/components/analytics/timeSeriesControls'
import ErrorState from '@/components/shared/ErrorState'
import LoadingSkeleton, { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import { Button, Select } from '@/components/ui'
import { exportChartAsCsv } from '@/lib/exportCsv'
import { formatCurrency } from '@/lib/formatters'

const COLORS = CHART_COLORS_WARM

interface EnhancedSubcategoryAnalysisProps {
  readonly dateRange?: { readonly start_date?: string; readonly end_date?: string }
  /**
   * When set, overrides the user's category dropdown selection so the
   * subcategory analysis matches a deep-link drill-down. The dropdown
   * stays interactive afterwards -- this is just the initial value.
   */
  readonly categoryFilter?: string | null
}

export default function EnhancedSubcategoryAnalysis({ dateRange, categoryFilter }: EnhancedSubcategoryAnalysisProps) {
  // Initial value reflects the URL filter when present. Callers re-mount
  // this component (via key={categoryFilter ?? 'all'}) when the filter
  // changes externally, so we don't need a useEffect sync that tripped
  // the rules-of-hooks "setState in effect" check.
  const [selectedCategory, setSelectedCategory] = useState<string>(
    categoryFilter ?? DEFAULT_SUBCATEGORY_FOCUS,
  )
  const [view, setView] = useState<TrendView>('heatmap')
  // Per-period by default so spend timing is visible (cumulative hides it).
  const [cumulative, setCumulative] = useState(false)
  const [granularityOverride, setGranularityOverride] = useState<Granularity | 'auto'>('auto')

  // Category dropdown list from the (date-scoped) category breakdown rollup.
  const {
    data: categoryData,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useCategoryBreakdown({
    transaction_type: 'expense',
    start_date: dateRange?.start_date,
    end_date: dateRange?.end_date,
  })
  const categories = useMemo(
    () => Object.keys(categoryData?.categories ?? {}).sort((a, b) => a.localeCompare(b)),
    [categoryData],
  )
  // The opening default or a deep link can be missing from the selected window.
  // Follow the dropdown to that window's largest category so the select, the
  // query and the chart name the same one.
  const activeCategory = useMemo(() => {
    const entries = Object.entries(categoryData?.categories ?? {})
    if (entries.length === 0 || entries.some(([name]) => name === selectedCategory)) return selectedCategory
    return entries.reduce((top, entry) => (entry[1].total > top[1].total ? entry : top))[0]
  }, [categoryData, selectedCategory])

  // Daily per-subcategory sums for the selected category, aggregated
  // server-side (date range + category filter in SQL). Client keeps its own
  // day/week/month bucketing so the ISO-week + label logic is unchanged.
  const {
    data: series,
    isLoading: isSeriesLoading,
    isError: isSeriesError,
    refetch: refetchSeries,
  } = useQuery({
    // Shared with the Expense Analysis page, which reads the opening category
    // for a newly selected window before handing that window down.
    ...expenseCategoryDailySeriesOptions(activeCategory, dateRange),
    enabled: Boolean(activeCategory),
  })

  const rows = useMemo(
    () => (series?.data ?? []).map(({ date, subcategory, amount }) => ({ date, name: subcategory || 'Uncategorized', amount })),
    [series],
  )
  const grid = useMemo(() => buildMonthGrid(rows), [rows])
  const { chartData, names, granularity } = useMemo(
    () => buildTrendLines(rows, { granularity: granularityOverride, cumulative, foldRest: true }),
    [rows, granularityOverride, cumulative],
  )
  // One month draws as ranked bars whatever the switch says, so it is not offered.
  const oneMonth = grid.months.length === 1
  const showLines = view === 'lines' && !oneMonth
  const periodTotal = grid.rows.reduce((sum, row) => sum + row.total, 0)

  const handleExport = () => {
    const filename = `subcategory-analysis-${activeCategory}.csv`
    if (showLines) exportChartAsCsv(filename, names, chartData)
    else exportChartAsCsv(filename, grid.rows.map((row) => row.name), monthGridRows(grid))
  }

  if (isCategoriesLoading) return <ChartSkeleton height="h-80" />

  if (isCategoriesError) {
    return (
      <ErrorState
        variant="card"
        title="Unable to load subcategory trend"
        message="Your spending categories couldn't be loaded. Try again to compare subcategories."
        onRetry={() => { void refetchCategories() }}
      />
    )
  }

  let chart = showLines ? (
    <TimeSeriesLineChart
      chartData={chartData}
      seriesKeys={names}
      colors={[...COLORS]}
      legendTotals={!cumulative}
      legendFormatter={(value) => value.length > 20 ? `${value.substring(0, 17)}...` : value}
      emptyMessage={`No data available for ${activeCategory}`}
      ariaLabel={`Line chart of subcategory spending over time within ${activeCategory}`}
    />
  ) : (
    <MonthGridHeatmap
      grid={grid}
      rowNoun="Subcategory"
      emptyMessage={`No data available for ${activeCategory}`}
      ariaLabel={`Spending by month for every subcategory of ${activeCategory}`}
    />
  )
  if (isSeriesLoading) {
    chart = (
      <output aria-busy="true" className="block">
        <span className="sr-only">Loading {activeCategory} subcategory trend</span>
        <LoadingSkeleton className="h-100 w-full" />
      </output>
    )
  } else if (isSeriesError) {
    chart = (
      <ErrorState
        variant="compact"
        title={`Unable to load ${activeCategory}`}
        message="This category's daily spending couldn't be loaded. Try again or pick another category."
        onRetry={() => { void refetchSeries() }}
      />
    )
  }

  return (
    <motion.div
      className="ledger-panel p-panel"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      <div className="space-y-tile">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-panel-title text-foreground">Subcategory trend</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Compare the subcategories inside one spending category.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!oneMonth && <TrendViewSwitch view={view} onChange={setView} />}
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExport}
              type="button"
              title="Export chart"
              aria-label="Export chart as CSV"
              className="p-0"
            >
              <Download className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Controls Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-3">
            {/* Category Dropdown */}
            <Select
              value={activeCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              options={categories.map((category) => ({ value: category, label: category }))}
              className="min-w-0 sm:min-w-50"
              aria-label="Category to analyze"
            />

            {showLines && (
              <>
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
              </>
            )}
          </div>

          <span className="text-xs text-muted-foreground">
            {series?.transaction_count ?? 0} transactions
            <span className="text-text-quaternary"> · </span>
            <span className="tabular-nums">{formatCurrency(periodTotal)} total</span>
            <span className="text-text-quaternary"> · </span>
            <span className="text-text-tertiary">
              {showLines ? `bucketed ${granularityAdverb(granularity)}` : 'by month'}
            </span>
          </span>
        </div>

        {/* Chart */}
        {chart}
      </div>
    </motion.div>
  )
}
