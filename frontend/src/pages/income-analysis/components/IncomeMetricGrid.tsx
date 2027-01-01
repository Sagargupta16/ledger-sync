import { Activity, BadgePercent, Briefcase, TrendingUp } from 'lucide-react'

import ProgressBar from '@/components/shared/ProgressBar'
import Sparkline from '@/components/shared/Sparkline'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors, rawColors } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'

interface IncomeMetricGridProps {
  readonly totalIncome: number
  readonly primaryIncomeType: string
  readonly primaryShare: number
  /** `undefined` when there is no completed-month pair to compare -- renders a dash. */
  readonly growthRate: number | undefined
  readonly incomeSeries: readonly number[]
  readonly cashbacksTotal: number
  readonly cashbackShare: number
}

// Theme-reactive classes for the DOM value; the Sparkline (SVG) keeps rawColors.
const GROWTH_TEXT_CLASS = {
  green: 'text-app-green',
  red: 'text-app-red',
  blue: 'text-app-blue',
} as const

export default function IncomeMetricGrid({
  totalIncome,
  primaryIncomeType,
  primaryShare,
  growthRate,
  incomeSeries,
  cashbacksTotal,
  cashbackShare,
}: IncomeMetricGridProps) {
  // An absent growth rate is a real state (nothing completed to compare against),
  // not zero: it reads "Not yet" in a neutral colour rather than a confident 0%.
  let growthColor: 'green' | 'red' | 'blue' = 'blue'
  if (growthRate !== undefined && growthRate > 0) growthColor = 'green'
  else if (growthRate !== undefined && growthRate < 0) growthColor = 'red'
  // With two or more months the rate is only absent when the first month earned nothing.
  const growthUnavailableNote = incomeSeries.length >= 2
    ? 'First month had no income to compare against'
    : 'Needs two completed months'

  return (
    <StatTiles label="Income summary">
      <StatTile tone="ink" label="Total Income" value={formatCurrency(totalIncome)} note="Selected period" icon={<TrendingUp />} color={colors.app.green} />
      <StatTile
        index={1}
        label="Primary Income Type"
        value={primaryIncomeType}
        note={primaryShare > 0 ? `${formatPercent(primaryShare)} of income` : undefined}
        icon={<Briefcase />}
        color={colors.app.blue}
      >
        {primaryShare > 0 && <ProgressBar value={primaryShare} color={colors.app.blue} />}
      </StatTile>
      <StatTile
        index={2}
        label="Growth Rate"
        value={growthRate === undefined ? 'Not yet' : formatPercent(growthRate, true)}
        valueClass={GROWTH_TEXT_CLASS[growthColor]}
        note={growthRate === undefined ? growthUnavailableNote : 'First vs latest month'}
        icon={<Activity />}
        color={colors.app[growthColor]}
      >
        {growthRate !== undefined && incomeSeries.length >= 2 && (
          <Sparkline
            data={[...incomeSeries]}
            color={rawColors.app[growthColor === 'red' ? 'red' : 'green']}
            height={32}
            showTooltip={false}
            ariaLabel="Income growth trend"
          />
        )}
      </StatTile>
      <StatTile
        index={3}
        label="Cashbacks Earned"
        value={formatCurrency(cashbacksTotal)}
        note={cashbacksTotal > 0 ? `${formatPercent(cashbackShare)} of income` : undefined}
        icon={<BadgePercent />}
        color={colors.app.teal}
      >
        {cashbacksTotal > 0 && <ProgressBar value={cashbackShare} color={colors.app.teal} />}
      </StatTile>
    </StatTiles>
  )
}
