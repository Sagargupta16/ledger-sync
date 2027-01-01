import { ArrowDownLeft, ArrowUpRight, ArrowRightLeft, TrendingUp } from 'lucide-react'

import { ProgressBar } from '@/components/shared'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { usePreferences } from '@/hooks/api/usePreferences'
import { formatCurrency, formatPercent } from '@/lib/formatters'

const DEFAULT_SAVINGS_GOAL = 20

interface FlowSummaryCardsProps {
  totalIncome: number
  totalExpense: number
  netSavings: number
  /** Null when the period has no income, so no rate exists. */
  savingsRate: number | null
}

export function FlowSummaryCards(props: Readonly<FlowSummaryCardsProps>) {
  const { totalIncome, totalExpense, netSavings, savingsRate } = props
  const savingsGoal = usePreferences().data?.savings_goal_percent ?? DEFAULT_SAVINGS_GOAL
  const metGoal = savingsRate !== null && savingsRate >= savingsGoal
  const rateText = savingsRate === null ? 'n/a' : formatPercent(savingsRate)
  let rateTone: string = metGoal ? 'text-app-green' : 'text-app-yellow'
  if (savingsRate === null) rateTone = 'text-muted-foreground'
  return (
    <StatTiles label="Cash flow summary">
      <StatTile label="Total Income" value={formatCurrency(totalIncome)} valueClass="text-income" note="Recorded inflow" icon={<ArrowDownLeft />} color={colors.financial.income} />
      <StatTile index={1} label="Total Expense" value={formatCurrency(totalExpense)} valueClass="text-expense" note="Excluding tax" icon={<ArrowUpRight />} color={colors.financial.expense} />
      <StatTile
        index={2}
        tone="ink"
        label="Net Savings"
        value={`${netSavings < 0 ? '-' : ''}${formatCurrency(Math.abs(netSavings))}`}
        valueClass={netSavings < 0 ? 'text-expense' : undefined}
        note={netSavings < 0 ? 'Deficit' : 'After expenses, recorded tax and classified losses'}
        icon={<ArrowRightLeft />}
        color={netSavings >= 0 ? colors.financial.savings : colors.financial.expense}
      />
      <StatTile index={3} label="Savings Rate" value={rateText} valueClass={rateTone} note={`${savingsGoal}% goal`} icon={<TrendingUp />} color={metGoal ? colors.app.green : colors.app.yellow}>
        <ProgressBar
          value={Math.max(savingsRate ?? 0, 0)}
          target={savingsGoal}
          color={metGoal ? colors.app.green : colors.app.yellow}
          height={8}
          ariaLabel={`Savings rate ${rateText} against ${savingsGoal}% goal`}
        />
      </StatTile>
    </StatTiles>
  )
}
