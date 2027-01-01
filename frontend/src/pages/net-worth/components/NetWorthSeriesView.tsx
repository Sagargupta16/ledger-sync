import { useMemo } from 'react'
import { motion } from 'motion/react'

import ChartRangeControls from '@/components/ui/ChartRangeControls'
import { useChartRange } from '@/components/ui/useChartRange'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { getTodayKey } from '@/lib/dateUtils'
import { formatCurrency, formatDate, formatPercent } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import { NO_SAVINGS_GROWTH } from '../netWorthCompound'
import { CATEGORY_CONFIG } from '../netWorthUtils'
import { NetWorthAreaPlot } from './NetWorthAreaPlot'
import { NetWorthChartSummary } from './NetWorthChartSummary'
import { getNetWorthChartView, type NetWorthTrendChartProps } from './netWorthChartView'
import { classShare, toNetWorthPlotRows, type NetWorthPlotRow } from './netWorthPlotRows'
import { projectionNote } from './netWorthProjectionNote'

const bandRange = (row: NetWorthPlotRow) =>
  typeof row.projectionLow === 'number' && typeof row.projectionHigh === 'number'
    ? `${formatCurrency(row.projectionLow)} to ${formatCurrency(row.projectionHigh)}`
    : 'Not applicable'

const amountOrNa = (value: unknown) => (typeof value === 'number' ? formatCurrency(value) : 'Not applicable')

/** The trend chart with its readouts: plain, with the projection, or split by asset type. */
export function NetWorthSeriesView(props: Readonly<NetWorthTrendChartProps>) {
  const {
    filteredNetWorthData,
    chartData,
    allCategories,
    showProjection,
    monthlyGrowth,
    savingsGrowth = NO_SAVINGS_GROWTH,
    anchor,
    milestoneRows,
  } = props
  const motionEnabled = useMotionStore((state) => state.mode === 'full')
  const { effectiveStacked, plotData } = getNetWorthChartView(props)
  // One row per date before anything indexes it: the zoom, the plot and the table.
  const rows = useMemo(() => toNetWorthPlotRows(plotData), [plotData])
  const range = useChartRange(rows.map((row) => String(row.date)))
  const showProjectionLine = showProjection && monthlyGrowth > 0 && !effectiveStacked
  // The straight line only differs from the compound one when the saving grows or shrinks.
  const showLinearLine = showProjectionLine && savingsGrowth.rate !== 0
  const lastProjection = showProjectionLine ? chartData.at(-1) : undefined

  // The fallback is currently unreachable -- `anchor` is null only when
  // `filteredNetWorthData` is empty, which the card handles, and the marker
  // also needs `monthlyGrowth > 0` (three points minimum). It stays for the
  // type, but as a LOCAL key: the x-axis is keyed on each point's local
  // `YYYY-MM-DD`, and `toISOString()` converts to UTC first, so the moment
  // this branch ever became live it would put the marker a day left of
  // today for every user east of UTC between midnight and their offset.
  const anchorDateIso = anchor?.date ?? getTodayKey()
  return (
    <>
      <NetWorthChartSummary
        filteredNetWorthData={filteredNetWorthData}
        allCategories={allCategories}
        milestoneRows={milestoneRows}
        effectiveStacked={effectiveStacked}
        showProjectionLine={showProjectionLine}
        showLinearLine={showLinearLine}
      />
      {rows.length > 6 && <ChartRangeControls range={range} label="Net worth chart range" />}
      <NetWorthAreaPlot
        rows={rows}
        allCategories={allCategories}
        effectiveStacked={effectiveStacked}
        showProjectionLine={showProjectionLine}
        showLinearLine={showLinearLine}
        anchor={anchor}
        anchorDateIso={anchorDateIso}
        milestoneRows={milestoneRows}
        range={range}
      />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-t border-border/70 pt-3 text-[11px] leading-5 text-muted-foreground">
        <p className="max-w-prose">
          {showProjectionLine
            ? projectionNote(monthlyGrowth, savingsGrowth)
            : 'The trend accumulates recorded income less expenses since your first transaction, so a shorter range starts from the balance already built up. Account balance totals above can differ.'}
          {effectiveStacked && ' The bands split that trend by the mix of your accounts today, so they are shares and not past balances.'}
        </p>
      </div>
      {lastProjection && typeof lastProjection.projected === 'number' && (
        <motion.p
          key={String(lastProjection.date)}
          initial={motionEnabled ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: motionEnabled ? 0.25 : 0 }}
          className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-muted-foreground"
        >
          Estimated {formatDate(String(lastProjection.date), { month: 'short', year: 'numeric' })}
          <span className="text-sm font-semibold tabular-nums text-app-blue">
            {formatCurrency(lastProjection.projected)}
          </span>
          {showLinearLine && typeof lastProjection.linear === 'number' && (
            <span>
              vs {formatCurrency(lastProjection.linear)} at the same saving every month
            </span>
          )}
        </motion.p>
      )}
      {chartDataTable<NetWorthPlotRow>(
        rows,
        [
          { header: 'Date', rowHeader: true, value: (row) => String(row.date ?? '') },
          { header: 'Cumulative net cash flow', value: (row) => typeof row.netWorth === 'number' ? formatCurrency(row.netWorth) : 'Not applicable' },
          ...allCategories.map((category) => ({
            header: `${(CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.other).label} share`,
            value: (row: NetWorthPlotRow) => typeof row[category] === 'number' ? formatPercent(classShare(row, category, allCategories)) : 'Not available',
          })),
          ...(showProjectionLine ? [
            { header: 'Projected median (estimate)', value: (row: NetWorthPlotRow) => amountOrNa(row.projected) },
            { header: 'Projected range (±1σ)', value: bandRange },
          ] : []),
          ...(showLinearLine ? [
            { header: 'Projection at the same saving every month', value: (row: NetWorthPlotRow) => amountOrNa(row.linear) },
          ] : []),
        ],
        'Net worth transaction trend: cumulative income less expenses. Future values are estimates.',
        (row, index) => `${String(row.date)}-${index}`,
      )}
    </>
  )
}
