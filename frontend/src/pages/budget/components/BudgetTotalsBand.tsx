import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { formatCurrency, formatPercent } from '@/lib/formatters'

import type { BudgetTotals } from '../categoryBudgetUtils'

interface Props {
  readonly totals: BudgetTotals
  readonly activeCount: number
}

/** This month across every active budget, as the page's headline cards. */
export function BudgetTotalsBand({ totals, activeCount }: Props) {
  const overspent = totals.left < 0
  const cells: ReadonlyArray<{
    readonly label: string
    readonly value: string
    readonly note: string
    readonly valueClass?: string
  }> = [
    {
      label: 'Budgeted',
      value: formatCurrency(totals.limit),
      note: `${activeCount} active ${activeCount === 1 ? 'budget' : 'budgets'}`,
    },
    {
      label: 'Spent',
      value: formatCurrency(totals.spent),
      note: `${formatPercent(totals.usedPct)} of budgeted`,
    },
    {
      label: overspent ? 'Over budget' : 'Left to spend',
      value: formatCurrency(Math.abs(totals.left)),
      note: overspent ? 'Spending passed the combined limit' : 'Across active budgets',
      valueClass: overspent ? 'text-app-red' : undefined,
    },
    {
      label: 'Need attention',
      value: String(totals.needAttention),
      note: `${totals.over} at or over the limit`,
      valueClass: totals.needAttention > 0 ? 'text-app-orange' : undefined,
    },
  ]

  return (
    <StatTiles label="Budgets this month">
      {cells.map((cell, index) => (
        <StatTile key={cell.label} {...cell} index={index} tone={index === 0 ? 'ink' : undefined} />
      ))}
    </StatTiles>
  )
}
