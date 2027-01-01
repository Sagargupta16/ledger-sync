/**
 * Multi-series line chart over time on the in-house chart kit: each series
 * draws in left to right after the one before, morphs when the data changes,
 * and long series get range presets above and a drag brush below. With two or
 * more series the legend toggles each one and the rest morph to the new axis.
 */

import { useMemo } from 'react'

import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import CartesianChart from '@/components/charts/CartesianChart'
import CartesianTooltip, { type TooltipSeries } from '@/components/charts/CartesianTooltip'
import ChartBrush from '@/components/charts/ChartBrush'
import Crosshair from '@/components/charts/Crosshair'
import Grid from '@/components/charts/Grid'
import LineSeries from '@/components/charts/LineSeries'
import { useCartesian } from '@/components/charts/chartContext'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import ChartRangeControls from '@/components/ui/ChartRangeControls'
import ChartSeriesLegend from '@/components/ui/ChartSeriesLegend'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { useChartRange } from '@/components/ui/useChartRange'
import { useCurrencyKey } from '@/hooks/useCurrencyKey'
import { chartDateKey, formatChartDate, formatChartPeriod } from '@/lib/chartDateLabels'
import { formatCurrency } from '@/lib/formatters'
import { SEMANTIC_COLORS } from '@/constants/chartColors'

import { useHiddenSeries } from './standardBarChartParts'

interface TimeSeriesLineChartProps {
  readonly chartData: Array<Record<string, number | string>>
  readonly seriesKeys: string[]
  readonly colors: string[]
  readonly legendFormatter?: (value: string) => string
  /**
   * The legend shows each series' total over every period instead of the latest one, which for
   * spending is the month still in progress. Only for per-period flows, never balances or running sums.
   */
  readonly legendTotals?: boolean
  readonly emptyMessage?: string
  readonly height?: number
  /** Accessible description of the chart (role=img); also captions the data table. */
  readonly ariaLabel?: string
}

/** Range presets and the brush appear past this many points. */
const ZOOM_AFTER = 6

export default function TimeSeriesLineChart({
  chartData,
  seriesKeys,
  colors,
  legendFormatter,
  legendTotals = false,
  emptyMessage = 'No data available',
  height = 400,
  ariaLabel,
}: TimeSeriesLineChartProps) {
  const dateKey = chartData.length > 0 && chartDateKey(String(chartData[0].period ?? ''))
    ? 'period'
    : 'displayPeriod'
  const labels = useMemo(() => chartData.map((row) => String(row[dateKey] ?? '')), [chartData, dateKey])
  const range = useChartRange(labels)
  const toggles = seriesKeys.length > 1
  const [hidden, toggleSeries] = useHiddenSeries(seriesKeys, toggles)
  // The brush overview and the screen-reader table come from the data alone, so brush steps and
  // legend toggles reuse them. The overview traces the total of every series, the whole chart's shape.
  const overview = useMemo(() => chartData.map((row) => seriesKeys.reduce((sum, key) => {
    const value = row[key]
    return typeof value === 'number' ? sum + value : sum
  }, 0)), [chartData, seriesKeys])
  const currencyKey = useCurrencyKey()
  const table = useMemo(() => {
    void currencyKey // formatCurrency reads the display currency at call time, so a switch rebuilds the cells
    return chartDataTable(
      chartData,
      [
        {
          header: 'Period',
          rowHeader: true,
          value: (row) => formatChartDate(String(row[dateKey] ?? '')),
        },
        ...seriesKeys.map((key) => ({
          header: legendFormatter?.(key) ?? key,
          value: (row: Record<string, number | string>) => {
            const value = row[key]
            return typeof value === 'number' ? formatCurrency(value) : String(value ?? '')
          },
        })),
      ],
      ariaLabel ?? 'Line chart data',
      (row, index) => `${String(row.displayPeriod ?? 'row')}-${index}`,
    )
  }, [chartData, seriesKeys, legendFormatter, dateKey, ariaLabel, currencyKey])

  if (chartData.length === 0 || seriesKeys.length === 0) {
    return <ChartEmptyState message={emptyMessage} height={height} />
  }

  const colorFor = (index: number) => colors[index % colors.length] ?? SEMANTIC_COLORS.investment
  const latest = chartData.at(-1)
  const reading = (key: string) => {
    const value = legendTotals
      ? chartData.reduce((sum, row) => sum + (Number(row[key]) || 0), 0)
      : latest?.[key]
    return typeof value === 'number' ? formatCurrency(value) : undefined
  }
  const latestCaption = latest?.[dateKey] ? `Latest: ${formatChartDate(String(latest[dateKey]))}` : undefined
  const zoomable = chartData.length > ZOOM_AFTER
  // Hidden series leave the scales and the tooltip; the legend, brush and table keep them all. Each
  // series keeps its index, so its colour and entrance timing never shift with what is hidden.
  const plotted = seriesKeys.flatMap((key, index) => (hidden.has(key) ? [] : [{ key, index }]))

  return (
    <>
      <ChartSeriesLegend
        items={seriesKeys.map((key, index) => ({
          key,
          label: legendFormatter?.(key) ?? key,
          color: colorFor(index),
          value: reading(key),
        }))}
        caption={legendTotals ? 'Totals for the period' : latestCaption}
        hidden={hidden}
        onToggle={toggles ? toggleSeries : undefined}
      />
      {zoomable && <ChartRangeControls range={range} />}
      <CartesianChart
        data={chartData}
        categoryKey={dateKey}
        series={plotted.map(({ key }) => ({ key }))}
        visibleRange={zoomable ? range : undefined}
        height={height}
        ariaLabel={ariaLabel}
        tooltip={<LargestFirstTooltip series={plotted.map(({ key, index }) => ({ key, label: key, color: colorFor(index) }))} />}
      >
        <Grid />
        <Crosshair />
        {/* Draws the zero line itself once a negative value pulls the axis below 0. */}
        <ValueAxis />
        <CategoryAxis tickFormatter={(key) => formatChartPeriod(key)} interval="preserveStartEnd" />
        {plotted.map(({ key, index }) => (
          <LineSeries key={key} dataKey={key} color={colorFor(index)} seriesIndex={index} />
        ))}
      </CartesianChart>
      {zoomable && <ChartBrush range={range} values={overview} ariaLabel="Chart zoom" />}
      {table}
    </>
  )
}

/**
 * The kit tooltip with the inspected row's series ordered largest value first,
 * as Recharts' itemSorter had it. Reordering `series` (not drawing the rows by
 * hand) keeps the kit's look, and the spoken reading follows the same order.
 */
function LargestFirstTooltip({ series }: Readonly<{ series: readonly TooltipSeries[] }>) {
  const { activeIndex, rows, numberAt } = useCartesian()
  const row = activeIndex === null ? undefined : rows[activeIndex]
  const ordered = row === undefined
    ? series
    : [...series].sort((a, b) => (numberAt(row, b.key) ?? 0) - (numberAt(row, a.key) ?? 0))
  return <CartesianTooltip series={ordered} />
}
