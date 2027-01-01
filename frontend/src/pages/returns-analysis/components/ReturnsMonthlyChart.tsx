import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import Bars from '@/components/charts/Bars'
import CartesianChart, { type SeriesSpec } from '@/components/charts/CartesianChart'
import CartesianTooltip from '@/components/charts/CartesianTooltip'
import ChartBrush from '@/components/charts/ChartBrush'
import Grid from '@/components/charts/Grid'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import Sparkline from '@/components/shared/Sparkline'
import ChartSection from '@/components/ui/ChartSection'
import ChartRangeControls from '@/components/ui/ChartRangeControls'
import TooltipValueList from '@/components/ui/TooltipValueList'
import { useChartRange } from '@/components/ui/useChartRange'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { formatChartDate, formatChartPeriod } from '@/lib/chartDateLabels'
import { formatCurrency } from '@/lib/formatters'
import { rawColors } from '@/constants/colors'

import ReturnsLegend from './ReturnsLegend'

interface MonthlyComboDatum {
  readonly month: string
  readonly income: number
  readonly expenses: number
  readonly net: number
  readonly cumulative: number
}

const SERIES: readonly SeriesSpec[] = [{ key: 'net' }]
const MARGIN = { right: 8 }

function getNetColor(net: number) {
  if (net < 0) return rawColors.app.red
  if (net > 0) return rawColors.app.green
  return rawColors.chart.neutral
}

function NetValue({
  value,
  className,
}: Readonly<{ value: number; className: string }>) {
  let color = 'text-foreground'
  if (value < 0) {
    color = 'text-app-red'
  } else if (value > 0) {
    color = 'text-app-green'
  }

  return (
    <p className={`${className} ${color}`}>
      {value > 0 ? '+' : ''}{formatCurrency(value)}
    </p>
  )
}

/** Heading, then income, expenses, the signed monthly net and the running total. */
function ComboTooltip({ point }: Readonly<{ point: MonthlyComboDatum }>) {
  const rows = [
    { label: 'Income', value: point.income, color: rawColors.app.green },
    { label: 'Expenses', value: point.expenses, color: rawColors.app.red },
    { label: 'Monthly net', value: point.net, color: getNetColor(point.net) },
    { label: 'Cumulative', value: point.cumulative, color: rawColors.app.blue },
  ]

  return (
    <>
      <p className="mb-3 border-b border-border/60 pb-2 text-xs font-medium text-foreground">{formatChartDate(point.month)}</p>
      <TooltipValueList rows={rows} />
    </>
  )
}

export default function ReturnsMonthlyChart({
  data,
}: Readonly<{ data: readonly MonthlyComboDatum[] }>) {
  // Resolved hex for the SVG attributes; the snapshot repaints them on a theme toggle.
  const app = usePaletteSnapshot(rawColors.app)
  const range = useChartRange(data.map((row) => row.month))
  const latest = data.at(-1)
  const periodNet = latest?.cumulative ?? 0
  // The grouping makes a row for every month with any transaction, so rows alone do not mean activity.
  const isEmpty = data.every((row) => row.income === 0 && row.expenses === 0)

  return (
    <ChartSection
      titleId="monthly-returns-title"
      title="Monthly Investment P&L"
      description="Each month's booked profit or loss, and how the total built up."
      descriptionClassName="text-pretty"
    >
      {isEmpty ? (
        <ChartEmptyState
          height={280}
          message="No realised investment activity in the selected period"
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-y border-border/70 py-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Cumulative realised P&amp;L</p>
              <NetValue
                value={periodNet}
                className="mt-1 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl"
              />
            </div>
            {data.length > 1 && (
              <div className="order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
                <Sparkline data={data.map((row) => row.cumulative)} color={app.blue} height={44} showTooltip={false} ariaLabel="Running total of realised profit and loss" />
              </div>
            )}
            {latest && (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Latest month · {formatChartPeriod(latest.month)}</p>
                <NetValue
                  value={latest.net}
                  className="mt-1 break-words text-lg font-semibold tabular-nums"
                />
              </div>
            )}
          </div>
          <ReturnsLegend />
          {data.length > 6 && <ChartRangeControls range={range} label="Investment returns chart range" />}
          <CartesianChart
            data={data}
            categoryKey="month"
            series={SERIES}
            categoryKind="band"
            visibleRange={range}
            margin={MARGIN}
            height={360}
            mobileHeight={300}
            ariaLabel="Bar chart of monthly realised investment profit or loss."
            tooltip={(
              <CartesianTooltip
                series={[
                  { key: 'income', label: 'Income', color: app.green },
                  { key: 'expenses', label: 'Expenses', color: app.red },
                  { key: 'net', label: 'Monthly net', color: app.green },
                  { key: 'cumulative', label: 'Cumulative', color: app.blue },
                ]}
                render={(_, index) => <ComboTooltip point={data[index]} />}
              />
            )}
          >
            <Grid />
            <ValueAxis zeroLine />
            <CategoryAxis interval="preserveStartEnd" />
            {/* Green for a profitable month, red for a loss, picked per row of the
            full data so a zoomed window never borrows another month's colour. */}
            <Bars dataKey="net" color={app.green} colorFor={(_, index) => getNetColor(data[index].net)} />
          </CartesianChart>
          {data.length > 6 && (
            <ChartBrush range={range} values={data.map((row) => row.cumulative)} ariaLabel="Investment returns chart zoom" />
          )}
          <div className="mt-4 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-border/70 pt-3 text-[11px] leading-5 text-muted-foreground">
            <p>Income and booked gains, less realised losses and broker costs.</p>
          </div>
          {chartDataTable(
            data,
            [
              { header: 'Month', rowHeader: true, value: (row) => formatChartDate(row.month) },
              { header: 'Income', value: (row) => formatCurrency(row.income) },
              { header: 'Expenses', value: (row) => formatCurrency(row.expenses) },
              { header: 'Monthly net', value: (row) => formatCurrency(row.net) },
              { header: 'Cumulative', value: (row) => formatCurrency(row.cumulative) },
            ],
            'Monthly realised investment income, expenses, net profit or loss and cumulative total.',
            (row) => row.month,
          )}
        </>
      )}
    </ChartSection>
  )
}
