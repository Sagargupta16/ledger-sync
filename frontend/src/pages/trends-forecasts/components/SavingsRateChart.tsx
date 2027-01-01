import { useMemo } from 'react'

import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import Bars from '@/components/charts/Bars'
import CartesianChart, { type SeriesSpec } from '@/components/charts/CartesianChart'
import CartesianTooltip, { type TooltipSeries } from '@/components/charts/CartesianTooltip'
import ChartBrush from '@/components/charts/ChartBrush'
import type { ChartRow } from '@/components/charts/chartContext'
import Crosshair from '@/components/charts/Crosshair'
import Grid from '@/components/charts/Grid'
import LineSeries from '@/components/charts/LineSeries'
import { ReferenceLine } from '@/components/charts/References'
import ChartRangeControls from '@/components/ui/ChartRangeControls'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { useChartRange } from '@/components/ui/useChartRange'
import { colors, cssVar } from '@/constants/colors'
import { formatMonthKey } from '@/lib/dateUtils'
import { formatPercent } from '@/lib/formatters'

import { RATE_FLOOR, type SavingsRateRow } from '../savingsRateRows'

interface SavingsRateChartProps {
  readonly rows: readonly SavingsRateRow[]
  readonly savingsGoalPercent: number
}

const SERIES: readonly SeriesSpec[] = [{ key: 'rate' }, { key: 'runningDrawn' }]
const MET = colors.app.green
/** Light enough for the goal and running lines to read across the bars. */
const MET_OPACITY = 0.5
const MISSED = cssVar('--overlay-7')
const LINE = colors.text.primary

const percentTick = (value: number) => `${Math.round(value)}%`
const rateText = (value: number) => (value < 0 ? `${formatPercent(value)} (deficit)` : formatPercent(value))
const monthName = (month: string) => formatMonthKey(month, { month: 'long', year: 'numeric' })

/** A bar per completed month against the goal, with the running rate as a thin line over them. */
export default function SavingsRateChart({ rows, savingsGoalPercent }: SavingsRateChartProps) {
  const range = useChartRange(rows.map((row) => row.month))
  const { startIndex, endIndex } = range
  const visibleRange = useMemo(() => ({ startIndex, endIndex }), [startIndex, endIndex])
  // Break-even and the goal stay inside the value axis, so both lines are always drawn.
  const extraValues = useMemo(() => [0, savingsGoalPercent], [savingsGoalPercent])
  const belowFloor = rows.slice(startIndex, endIndex + 1).some((row) => row.rate !== null && row.rate < RATE_FLOOR)
  const noIncome = rows.filter((row) => row.rate === null).length
  const tooltip: readonly TooltipSeries[] = [
    { key: 'rate', label: 'This month', color: MET, format: rateText },
    { key: 'running', label: 'Running rate to date', color: LINE, format: rateText },
  ]
  const zoomable = rows.length > 6

  return (
    <>
      <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground" aria-label="Savings rate chart series">
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: MET, opacity: MET_OPACITY }} aria-hidden="true" />
          Month at or above goal
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: MISSED }} aria-hidden="true" />
          Month below goal
        </li>
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded-full" style={{ backgroundColor: LINE }} aria-hidden="true" />
          Running rate
        </li>
        <li className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-app-green" aria-hidden="true" />{' '}
          Target: <span className="tabular-nums text-app-green">{savingsGoalPercent}%</span>
        </li>
      </ul>
      {zoomable && <ChartRangeControls range={range} label="Savings rate chart range" />}
      <CartesianChart
        data={rows}
        categoryKey="month"
        categoryKind="band"
        series={SERIES}
        extraValues={extraValues}
        valueDomain={belowFloor ? [RATE_FLOOR, 'auto'] : undefined}
        visibleRange={visibleRange}
        height={300}
        mobileHeight={260}
        ariaLabel="Monthly savings rate as bars against the savings goal, with the running rate to date as a line"
        tooltip={(
          <CartesianTooltip
            series={tooltip}
            formatLabel={monthName}
            footer={(row: ChartRow) => (row.rate === null ? 'No income this month, so no rate of its own' : null)}
          />
        )}
      >
        <Grid />
        {/* Break-even is the reference line below, so the axis adds no second zero line. */}
        <ValueAxis tickFormatter={percentTick} zeroLine={false} />
        <CategoryAxis interval="preserveStartEnd" />
        <Crosshair />
        <Bars
          dataKey="rate"
          color={MISSED}
          colorFor={(row) => (Number(row.rate) >= savingsGoalPercent ? MET : MISSED)}
          fillOpacity={(row) => (Number(row.rate) >= savingsGoalPercent ? MET_OPACITY : 1)}
          highlightBand={false}
        />
        <ReferenceLine value={0} variant="zero" />
        <ReferenceLine value={savingsGoalPercent} variant="goal" />
        <LineSeries dataKey="runningDrawn" color={LINE} strokeWidth={1.5} seriesIndex={1} />
      </CartesianChart>
      {zoomable && <ChartBrush range={range} values={rows.map((row) => row.runningDrawn ?? 0)} ariaLabel="Savings rate zoom" />}
      {(belowFloor || noIncome > 0) && (
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {noIncome > 0 && `${noIncome} ${noIncome === 1 ? 'month' : 'months'} without income ${noIncome === 1 ? 'has' : 'have'} no bar. `}
          {belowFloor && `Bars stop at ${RATE_FLOOR}%; the exact rate is in the reading for that month.`}
        </p>
      )}
      {chartDataTable(
        rows,
        [
          { header: 'Month', rowHeader: true, value: (row) => monthName(row.month) },
          { header: 'Savings rate', value: (row) => (row.rate === null ? 'No income' : rateText(row.rate)) },
          { header: 'Running rate to date', value: (row) => (row.running === null ? 'Not available' : rateText(row.running)) },
        ],
        'Savings rate by month',
        (row) => row.month,
      )}
    </>
  )
}
