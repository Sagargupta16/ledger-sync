import { useMemo } from 'react'

import AreaSeries from '@/components/charts/AreaSeries'
import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import CartesianChart, { type SeriesSpec } from '@/components/charts/CartesianChart'
import CartesianTooltip from '@/components/charts/CartesianTooltip'
import Crosshair from '@/components/charts/Crosshair'
import Grid from '@/components/charts/Grid'
import LineSeries from '@/components/charts/LineSeries'
import { ReferenceDot, ReferenceLine } from '@/components/charts/References'
import { colors } from '@/constants/colors'
import { formatMonthKey, getTodayKey } from '@/lib/dateUtils'
import { formatCurrencyShort } from '@/lib/formatters'

import { buildStairs, nextMilestone } from '../milestoneStairs'
import type { MilestoneRow } from '../netWorthProjection'
import MilestoneStepMarks from './MilestoneStepMarks'

interface MilestoneStaircaseProps {
  readonly rows: readonly MilestoneRow[]
  readonly currentNetWorth: number
  readonly anchorDate: string | null
}

const SERIES: readonly SeriesSpec[] = [{ key: 'reached' }, { key: 'expected' }]

/** Targets as steps along time: solid once reached, dashed where the projection expects them. */
export default function MilestoneStaircase({ rows, currentNetWorth, anchorDate }: MilestoneStaircaseProps) {
  const today = getTodayKey()
  const anchorMonth = (anchorDate ?? today).slice(0, 7)
  const stairs = useMemo(() => buildStairs(rows, anchorMonth), [rows, anchorMonth])
  const next = nextMilestone(rows)
  const undatedNext = next?.date === null ? next : undefined
  // The chart keeps the next target in view even when it has no date and so no step.
  const extraValues = next ? [currentNetWorth, next.value] : [currentNetWorth]
  if (!stairs) return null

  const hasDipped = rows.some((row) => row.status === 'achieved' && row.stableSince === null)
  const hasExpected = stairs.steps.some((step) => step.row.status === 'upcoming')
  const now = anchorMonth === today.slice(0, 7) ? 'Now' : formatMonthKey(anchorMonth)
  return (
    <div className="min-w-0">
      <ul aria-label="Milestone chart key" className="mb-2 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-5 rounded-full bg-app-blue" />
          Reached
        </li>
        {hasDipped && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-app-yellow" />
            Reached, then dipped below
          </li>
        )}
        {hasExpected && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-app-blue" />
            Expected
          </li>
        )}
      </ul>
      <CartesianChart
        data={stairs.rows}
        categoryKey="month"
        series={SERIES}
        extraValues={extraValues}
        height={320}
        mobileHeight={280}
        ariaLabel={`Net worth milestones as a staircase over time: reached targets are solid, expected ones dashed. ${now} ${formatCurrencyShort(currentNetWorth)}${next ? `, next target ${next.label}${next.date ? ` around ${formatMonthKey(next.date)}` : ''}` : ''}. The list under the chart has every date.`}
        tooltip={(
          <CartesianTooltip
            series={[
              { key: 'reached', label: 'Highest target reached', color: colors.app.blue },
              { key: 'due', label: 'Expected by then', color: colors.app.blue },
            ]}
            formatValue={formatCurrencyShort}
          />
        )}
      >
        <Grid />
        <ValueAxis />
        <CategoryAxis interval="preserveStartEnd" />
        <Crosshair />
        <AreaSeries dataKey="reached" color={colors.app.blue} curve="step" strokeWidth={2.5} fillOpacity={0.24} />
        <LineSeries dataKey="expected" color={colors.app.blue} curve="step" dash="5 4" strokeWidth={2} seriesIndex={1} />
        <ReferenceLine
          category={anchorMonth}
          color={colors.text.tertiary}
          dash="none"
          label={`${now} ${formatCurrencyShort(currentNetWorth)}`}
          labelColor={colors.text.primary}
        />
        {undatedNext && (
          <ReferenceLine value={undatedNext.value} variant="target" label={`Next ${undatedNext.label}`} labelPosition="insideTopLeft" labelColor={colors.text.primary} />
        )}
        <MilestoneStepMarks steps={stairs.steps} anchorMonth={anchorMonth} />
        <ReferenceDot category={anchorMonth} value={currentNetWorth} color={colors.text.primary} />
      </CartesianChart>
    </div>
  )
}
