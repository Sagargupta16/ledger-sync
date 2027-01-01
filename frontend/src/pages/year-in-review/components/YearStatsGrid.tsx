import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

import { ProgressBar } from '@/components/shared'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { usePreferences } from '@/hooks/api/usePreferences'
import { formatCurrencyCompact, formatPercent } from '@/lib/formatters'

import type { useYearInReview } from '../useYearInReview'

type YearStats = ReturnType<typeof useYearInReview>['stats']

interface YearStatsGridProps {
  readonly stats: YearStats
}

const DEFAULT_SAVINGS_GOAL = 20

export default function YearStatsGrid({ stats }: YearStatsGridProps) {
  const savingsGoal = usePreferences().data?.savings_goal_percent ?? DEFAULT_SAVINGS_GOAL
  const savingsColor = stats.savingsRate >= savingsGoal ? colors.app.green : colors.app.orange
  return (
    <StatTiles label="Year summary">
      <StatTile tone="ink" label="Total Spending" value={formatCurrencyCompact(stats.totalExpense)} icon={<TrendingDown />} color={colors.app.red} />
      <StatTile index={1} label="Total Earning" value={formatCurrencyCompact(stats.totalIncome)} icon={<TrendingUp />} color={colors.app.green} />
      <StatTile
        index={2}
        label="Savings Rate"
        value={formatPercent(stats.savingsRate)}
        icon={stats.savingsRate >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
        color={savingsColor}
      >
        <ProgressBar
          value={stats.savingsRate}
          target={savingsGoal}
          color={savingsColor}
          height={8}
          ariaLabel={`Savings rate ${stats.savingsRate.toFixed(1)} percent against a ${savingsGoal} percent target`}
        />
      </StatTile>
      <StatTile index={3} label="Daily Average" value={formatCurrencyCompact(stats.dailyAvg)} icon={<BarChart3 />} color={colors.app.blue} />
    </StatTiles>
  )
}
