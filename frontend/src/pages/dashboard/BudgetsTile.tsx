import ProgressBar from '@/components/shared/ProgressBar'
import { ROUTES } from '@/constants'
import { useBudgets } from '@/hooks/api/useAnalyticsV2'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/formatters'
import { budgetLabel, budgetStatus, budgetTotals, splitBudgets, statusLabel, STATUS_STYLE } from '@/pages/budget/categoryBudgetUtils'

import Tile from './Tile'

const SHOWN = 4

/** This month's most-used budgets; the tick on each bar is its alert threshold. */
export default function BudgetsTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const query = useBudgets({ active_only: true })
  const { active } = splitBudgets(query.data ?? [])
  const attention = budgetTotals(active).needAttention
  const summary = attention > 0 ? `${attention} of ${active.length} at risk` : 'All on track'

  return (
    <Tile
      title="Budgets"
      to={ROUTES.BUDGETS}
      period={active.length > 0 ? `${summary} this month` : undefined}
      index={index}
      className={className}
      isLoading={query.isLoading}
      isError={query.isError && !query.data}
      onRetry={() => void query.refetch()}
    >
      {active.length === 0 ? (
        <p className="text-xs leading-5 text-muted-foreground">No active budgets yet.</p>
      ) : (
        <ul className="space-y-3 pt-1">
          {active.slice(0, SHOWN).map((budget) => {
            const style = STATUS_STYLE[budgetStatus(budget)]
            const used = formatPercent(budget.usage_pct, false, 0)
            return (
              <li key={budget.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-muted-foreground" title={budgetLabel(budget)}>{budgetLabel(budget)}</span>
                  <span className={cn('shrink-0 font-medium tabular-nums', style.textClass)}>{used}</span>
                </div>
                <ProgressBar
                  value={budget.usage_pct}
                  target={budget.alert_threshold}
                  color={style.barColor}
                  ariaLabel={`${budgetLabel(budget)} budget ${used} used, ${statusLabel(budget)}`}
                />
              </li>
            )
          })}
        </ul>
      )}
    </Tile>
  )
}
