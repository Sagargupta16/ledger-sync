import { useMemo } from 'react'

import { motion } from 'motion/react'

import AreaSeries from '@/components/charts/AreaSeries'
import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import CartesianChart from '@/components/charts/CartesianChart'
import type { TooltipSeries } from '@/components/charts/CartesianTooltip'
import ChartBrush from '@/components/charts/ChartBrush'
import Crosshair from '@/components/charts/Crosshair'
import Grid from '@/components/charts/Grid'
import LineSeries from '@/components/charts/LineSeries'
import { ReferenceLine } from '@/components/charts/References'
import SoFarSeries, { SoFarLegendItem } from '@/components/charts/SoFarSeries'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import { chartDataTable } from '@/components/ui/chartDataTable'
import ChartRangeControls from '@/components/ui/ChartRangeControls'
import { useChartRange } from '@/components/ui/useChartRange'
import { useChartDimensions } from '@/hooks/useChartDimensions'
import { formatChartPeriod } from '@/lib/chartDateLabels'
import { rollingAvgCaption } from '@/lib/chartUtils'
import { formatMonthKey } from '@/lib/dateUtils'
import { formatCurrency } from '@/lib/formatters'
import { SO_FAR_SERIES, withMonthSoFar, type MonthSoFar } from '@/lib/monthSoFar'
import { SCROLL_FADE_UP } from '@/constants/animations'
import { colors } from '@/constants/colors'
import ValueSortedTooltip from '@/pages/income-analysis/components/ValueSortedTooltip'

/** Every plotted key, so the value axis spans the total and its average. */
const SERIES = [{ key: 'expense' }, { key: 'expenseAvg' }, ...SO_FAR_SERIES] as const
/** The monthly total keeps the expense colour; the average is neutral, as on /forecasts. */
const TOTAL_COLOR = colors.app.red
const AVERAGE_COLOR = colors.text.secondary

const monthHeading = (month: string) => formatMonthKey(month, { month: 'long', year: 'numeric' })

interface MonthlyTrendDatum {
  month: string
  label: string
  expense: number
  /** Undefined until a full rolling window exists -- see `useSpendingAnalysis`. */
  expenseAvg?: number
}

interface ExpenseTrendSectionProps {
  readonly monthlyTrendData: MonthlyTrendDatum[]
  /** The month in progress up to today: drawn faded, in no average or peak. */
  readonly monthSoFar: MonthSoFar | null
  readonly peakExpense: number
  readonly monthlyAvgSpending: number
  /**
   * On-chart text for the Avg reference line, which must name the divisor the
   * mean was taken over. A bare "Avg: <amount>" over a calendar-month mean can
   * sit below every bar on a sparse window while calling itself their average;
   * see `monthlyAvgLineLabelFor`.
   */
  readonly monthlyAvgLineLabel: string
  /** Count of months that have a real rolling average (not the data length). */
  readonly rollingAvgPointCount: number
  readonly rollingAvgMonths: number
}

export default function ExpenseTrendSection({
  monthlyTrendData,
  monthSoFar,
  peakExpense,
  monthlyAvgSpending,
  monthlyAvgLineLabel,
  rollingAvgPointCount,
  rollingAvgMonths,
}: ExpenseTrendSectionProps) {
  const dimensions = useChartDimensions()
  const rows = useMemo(() => withMonthSoFar(monthlyTrendData, 'expense', monthSoFar), [monthlyTrendData, monthSoFar])
  const hasSoFar = rows.length > monthlyTrendData.length
  const range = useChartRange(rows.map((row) => row.month))
  const latestAvg = monthlyTrendData.findLast((row) => row.expenseAvg !== undefined)?.expenseAvg
  const averageName = `${rollingAvgMonths}-month average`
  // One month is a single dot with no trend, average line or second point to read.
  if (rows.length === 1) return null
  const tooltipSeries: TooltipSeries[] = [
    { key: 'expense', label: 'Spending', color: TOTAL_COLOR },
    { key: 'expenseAvg', label: `Spending (${rollingAvgMonths}m avg)`, color: AVERAGE_COLOR },
    { key: 'soFar', label: 'Spending so far', color: TOTAL_COLOR },
  ]

  return (
    <motion.section
      className="ledger-panel min-w-0 p-panel"
      {...SCROLL_FADE_UP}
      aria-labelledby="expense-trend-title"
    >
      <div className="space-y-tile">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 max-w-xl">
            <h2 id="expense-trend-title" className="text-panel-title text-foreground">
              Expense Trend
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {rollingAvgCaption(rollingAvgPointCount, rollingAvgMonths)}
            </p>
          </div>
          {monthlyTrendData.length > 0 && (
            <dl className="shrink-0 border-t border-border pt-3 sm:border-0 sm:pt-0 sm:text-right">
              <dt className="text-xs text-muted-foreground">Average monthly spending</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-app-red">
                {formatCurrency(monthlyAvgSpending)}
              </dd>
            </dl>
          )}
        </div>

        {monthlyTrendData.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-border/60 py-3">
              <ul aria-label="Expense chart series" className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <span className="h-0.5 w-5 rounded-full bg-app-red" aria-hidden="true" />{' '}
                  Monthly spending
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-dashed border-text-secondary" aria-hidden="true" />
                  {latestAvg === undefined ? averageName : `${averageName}, latest ${formatCurrency(latestAvg)}`}
                </li>
                {hasSoFar && <SoFarLegendItem color={TOTAL_COLOR} label="This month so far" />}
              </ul>
              {/* The range controls below name the dates themselves. */}
              {rows.length <= 6 && (
                <p className="text-xs tabular-nums text-muted-foreground">
                  {formatChartPeriod(monthlyTrendData[0].month)} to {formatChartPeriod(rows.at(-1)!.month)}{hasSoFar && ' (so far)'}
                </p>
              )}
            </div>
            {rows.length > 6 && <ChartRangeControls range={range} label="Spending chart range" />}
            <CartesianChart
              data={rows}
              categoryKey="month"
              series={SERIES}
              categoryKind="point"
              // Both references join the value domain, so a zoom never pushes their lines off the plot.
              extraValues={[peakExpense, monthlyAvgSpending]}
              visibleRange={range}
              height={360}
              mobileHeight={260}
              ariaLabel={`Monthly spending over time with a ${rollingAvgMonths}-month rolling average, plus peak and average reference lines`}
              tooltip={<ValueSortedTooltip series={tooltipSeries} formatLabel={monthHeading} />}
            >
              <Grid />
              <Crosshair />
              <ValueAxis />
              <CategoryAxis interval="preserveStartEnd" />
              {/* The total draws in as its fill wipes behind it; the average wipes in just after. */}
              <AreaSeries dataKey="expense" color={TOTAL_COLOR} strokeWidth={2.5} fillOpacity={0.24} />
              {hasSoFar && <SoFarSeries color={TOTAL_COLOR} />}
              {/* showDots 'auto' marks a lone average point, which a stroke cannot show. */}
              <LineSeries dataKey="expenseAvg" color={AVERAGE_COLOR} strokeWidth={2} dash="6 3" seriesIndex={1} />
              <ReferenceLine value={peakExpense} variant="peak" />
              <ReferenceLine value={monthlyAvgSpending} variant="avg" />
            </CartesianChart>
            {rows.length > 6 && (
              <ChartBrush range={range} values={rows.map((row) => row.expense ?? row.soFar ?? 0)} ariaLabel="Spending chart zoom" />
            )}
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-relaxed text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="w-5 border-t border-dotted border-text-secondary" aria-hidden="true" />{' '}
                Reference lines
              </span>
              <span>Peak: <span className="tabular-nums text-foreground">{formatCurrency(peakExpense)}</span></span>
              <span className="tabular-nums">{monthlyAvgLineLabel}</span>
            </p>
            {chartDataTable(
              rows,
              [
                { header: 'Month', rowHeader: true, value: (row) => `${monthHeading(row.month)}${row.soFar === undefined ? '' : ' (so far)'}` },
                { header: 'Spending', value: (row) => formatCurrency(row.expense ?? row.soFar ?? 0) },
                { header: `${rollingAvgMonths}-month average`, value: (row) => row.expenseAvg === undefined ? 'Not available' : formatCurrency(row.expenseAvg) },
              ],
              'Monthly spending and rolling average',
              (row) => row.month,
            )}
          </>
        ) : (
          <ChartEmptyState
            height={dimensions.chartHeight}
            message="No spending in this range. Try a wider date range or upload more statements."
          />
        )}
      </div>
    </motion.section>
  )
}
