import { useMemo } from 'react'

import AreaSeries from '@/components/charts/AreaSeries'
import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import CartesianChart, { type SeriesSpec } from '@/components/charts/CartesianChart'
import CartesianTooltip, { type TooltipSeries } from '@/components/charts/CartesianTooltip'
import Grid from '@/components/charts/Grid'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { rawColors } from '@/constants/colors'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { formatCurrency, formatPercent } from '@/lib/formatters'

import { buildPayeeCurve, payeeSummary } from '../merchantUtils'
import PayeeCutMark from './PayeeCutMark'

interface PayeeCurveProps {
  readonly spendByLabel: Record<string, number>
  readonly threshold: number
}

const SERIES: readonly SeriesSpec[] = [{ key: 'share' }]
const SHARE_DOMAIN = [0, 100] as const
const SHARE_TICKS = [0, 20, 40, 60, 80, 100]
const MARGIN = { left: 48, right: 12 }
const shareTick = (value: number) => `${value}%`
const rankTick = (rank: string) => rank

/** How fast spending adds up over every payee, biggest first, with the point where it reaches the threshold. */
export default function PayeeCurve({ spendByLabel, threshold }: PayeeCurveProps) {
  const { blue, orange } = usePaletteSnapshot(rawColors.app)
  const { points, cut } = useMemo(() => buildPayeeCurve(spendByLabel, threshold), [spendByLabel, threshold])
  const payees = points.slice(1)
  const tooltip = useMemo<TooltipSeries[]>(() => [
    { key: 'amount', label: 'Spend', color: orange, format: (value) => formatCurrency(value) },
    { key: 'share', label: 'Share so far', color: blue, format: (value) => formatPercent(value) },
  ], [blue, orange])

  return (
    <section className="ledger-panel flex h-full min-w-0 flex-col p-panel" aria-labelledby="payee-curve-title">
      <h2 id="payee-curve-title" className="text-panel-title text-foreground">Which payees drive the spend</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {payeeSummary(payees.length, cut.count, threshold)}
      </p>
      {payees.length === 0 ? (
        <ChartEmptyState height={320} message="No payees match these filters. Clear the filters to see the full payee list." />
      ) : (
        <>
          <p className="mb-1 mt-4 text-xs text-text-tertiary">Share of tracked spend, adding payees one by one</p>
          {/* Fills what the list beside it leaves; the absolute box gives the chart a height to take. */}
          <div className="relative min-h-72 flex-1">
            <div className="absolute inset-0">
              <CartesianChart
                data={points}
                categoryKey="rank"
                series={SERIES}
                valueDomain={SHARE_DOMAIN}
                valueTicks={SHARE_TICKS}
                margin={MARGIN}
                height="fill"
                ariaLabel={`Running share of payee spending, largest payee first: ${cut.count} of ${payees.length} payees reach ${formatPercent(cut.share)}`}
                tooltip={<CartesianTooltip series={tooltip} formatLabel={(rank) => points[Number(rank)]?.label ?? rank} />}
              >
                <Grid />
                <ValueAxis tickFormatter={shareTick} />
                <CategoryAxis tickFormatter={rankTick} />
                <AreaSeries dataKey="share" color={blue} fillOpacity={0.3} />
                <PayeeCutMark count={cut.count} total={payees.length} share={cut.share} threshold={threshold} color={orange} />
              </CartesianChart>
            </div>
          </div>
          <p className="mt-1 text-center text-xs text-text-tertiary">Number of payees, biggest first</p>
          {chartDataTable(
            payees,
            [
              { header: 'Payee', rowHeader: true, value: (point) => point.label },
              { header: 'Spend', value: (point) => formatCurrency(point.amount) },
              { header: 'Cumulative share', value: (point) => formatPercent(point.share) },
            ],
            'Which payees drive the spend data',
            (point) => point.rank,
          )}
        </>
      )}
    </section>
  )
}
