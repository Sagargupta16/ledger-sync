import CircularProgress from '@/components/shared/CircularProgress'
import { ROUTES } from '@/constants'
import { colors } from '@/constants/colors'
import { useGoals } from '@/hooks/api/useAnalyticsV2'
import { formatCurrencyCompact, formatPercent } from '@/lib/formatters'

import Tile from './Tile'

const SHOWN = 4

/** Goals still being saved for, closest to done first. */
export default function GoalsTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const query = useGoals()
  const goals = query.data ?? []
  const open = goals.filter((goal) => !goal.is_achieved).sort((a, b) => b.progress_pct - a.progress_pct)

  return (
    <Tile
      title="Goals"
      to={ROUTES.GOALS}
      period={goals.length > 0 ? `${goals.length - open.length} of ${goals.length} reached` : undefined}
      index={index}
      className={className}
      isLoading={query.isLoading}
      isError={query.isError && !query.data}
      onRetry={() => void query.refetch()}
    >
      {open.length === 0 ? (
        <p className="text-xs leading-5 text-muted-foreground">{goals.length > 0 ? 'Every goal is reached.' : 'No goals yet.'}</p>
      ) : (
        <ul className="grid flex-1 grid-cols-2 content-center gap-x-3 gap-y-4 pt-1">
          {open.slice(0, SHOWN).map((goal) => (
            <li key={goal.id} className="flex min-w-0 items-center gap-3">
              <span className="relative inline-flex shrink-0 items-center justify-center">
                <CircularProgress progress={goal.progress_pct} color={colors.app.purple} size={52} strokeWidth={5} />
                <span className="absolute text-xs font-medium tabular-nums text-foreground">{formatPercent(goal.progress_pct, false, 0)}</span>
              </span>
              <span className="min-w-0 text-xs leading-5">
                <span className="line-clamp-2 text-foreground" title={goal.name}>{goal.name}</span>
                <span className="hidden tabular-nums text-text-tertiary sm:block">
                  {formatCurrencyCompact(goal.current_amount)} of {formatCurrencyCompact(goal.target_amount)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tile>
  )
}
