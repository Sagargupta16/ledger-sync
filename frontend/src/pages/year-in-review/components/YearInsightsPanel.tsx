import { motion } from 'motion/react'
import { Flame, Sun, Moon, TrendingDown, TrendingUp, BarChart3 } from 'lucide-react'

import { formatCurrencyCompact, formatDate } from '@/lib/formatters'
import { colors } from '@/constants/colors'

import InsightRow from './InsightRow'
import { MONTHS_SHORT } from '../types'
import type { useYearInReview } from '../useYearInReview'

type Stats = ReturnType<typeof useYearInReview>['stats']

interface YearInsightsPanelProps {
  readonly stats: Stats
}

function formatDayLabel(date: string): string {
  return formatDate(date, { month: 'short', day: 'numeric' })
}

export default function YearInsightsPanel({ stats }: YearInsightsPanelProps) {
  const monthSpend = (month: string) => {
    const index = MONTHS_SHORT.indexOf(month)
    return index < 0 ? undefined : formatCurrencyCompact(stats.monthlyExpense[index])
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="ledger-panel space-y-tile p-panel"
    >
      <h2 className="text-panel-title flex items-center gap-2">
        Quick Insights
      </h2>

      <InsightRow
        icon={Sun}
        label="Best Month (lowest spend)"
        value={stats.bestMonth}
        subtitle={monthSpend(stats.bestMonth)}
        color={colors.app.green}
      />
      <InsightRow
        icon={Moon}
        label="Worst Month (highest spend)"
        value={stats.worstMonth}
        subtitle={monthSpend(stats.worstMonth)}
        color={colors.app.red}
      />
      <InsightRow
        icon={Flame}
        label="Longest no-spend streak"
        value={`${stats.maxStreak} ${stats.maxStreak === 1 ? 'day' : 'days'}`}
        color={colors.app.orange}
      />
      <InsightRow
        icon={TrendingDown}
        label="Biggest spending day"
        value={
          stats.biggestExpenseDay.date
            ? `${formatCurrencyCompact(stats.biggestExpenseDay.amount)}`
            : 'N/A'
        }
        subtitle={
          stats.biggestExpenseDay.date ? formatDayLabel(stats.biggestExpenseDay.date) : undefined
        }
        color={colors.app.red}
      />
      <InsightRow
        icon={TrendingUp}
        label="Biggest income day"
        value={
          stats.biggestIncomeDay.date
            ? `${formatCurrencyCompact(stats.biggestIncomeDay.amount)}`
            : 'N/A'
        }
        subtitle={
          stats.biggestIncomeDay.date ? formatDayLabel(stats.biggestIncomeDay.date) : undefined
        }
        color={colors.app.green}
      />
      <InsightRow
        icon={BarChart3}
        label="Days with expenses"
        value={`${stats.daysWithExpense} of ${stats.elapsedDays}`}
        subtitle={
          stats.elapsedDays > 0
            ? `${Math.round((stats.daysWithExpense / stats.elapsedDays) * 100)}% of days`
            : undefined
        }
        color={colors.app.blue}
      />

      <div className="pt-3 mt-3 border-t border-border">
        <p className="text-xs text-text-tertiary mb-1">Total Savings</p>
        <p
          className={`text-xl font-bold ${stats.totalSavings >= 0 ? 'text-app-green' : 'text-app-red'}`}
        >
          {stats.totalSavings >= 0 ? '+' : ''}
          {formatCurrencyCompact(stats.totalSavings)}
        </p>
      </div>
    </motion.div>
  )
}
