import ProgressBar from '@/components/shared/ProgressBar'
import { colors } from '@/constants/colors'
import { computeGoalPace } from '@/lib/finance/goalProjection'
import { formatCurrency } from '@/lib/formatters'

import { goalTypeColor, goalTypeLabel } from '../constants'
import type { GoalProjection } from '../types'
import GoalCardActions, { type GoalCardActionsProps } from './GoalCardActions'
import GoalProjections from './GoalProjections'

/** What a goal ring opens to: exact amounts, pace, projection, notes and the edits. */
export default function GoalDetails({
  goal,
  effectiveAmount,
  projection,
  avgMonthlySavings,
  ...actions
}: Readonly<GoalCardActionsProps & {
  projection: GoalProjection
  avgMonthlySavings: number | null
}>) {
  const progressPct = goal.target_amount > 0 ? (effectiveAmount / goal.target_amount) * 100 : 0
  const figures = [
    { label: 'Allocated', value: effectiveAmount },
    { label: 'Target', value: goal.target_amount },
    { label: 'Remaining', value: Math.max(0, goal.target_amount - effectiveAmount) },
  ]

  // "On-pace" tick: the % of the target you should have funded by now, given how
  // much of the goal's timeline (start_date -> target_date) has elapsed. The fill
  // shows where you ARE; this tick shows where you SHOULD be -- the gap is the story.
  const onPacePct = computeGoalPace(goal, projection)

  return (
    <div className="mt-4 border-t border-[var(--hairline-1)] pt-4">
      <p className="text-xs leading-5 text-text-tertiary">{goalTypeLabel(goal.goal_type)}</p>
      <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {figures.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs leading-5 text-text-tertiary">{label}</dt>
            <dd className="ledger-figure break-words text-sm font-medium text-foreground">{formatCurrency(value)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <ProgressBar
          value={progressPct}
          color={goalTypeColor(goal.goal_type)}
          height={8}
          target={onPacePct}
          ariaLabel={`${goal.name} progress: ${Math.round(progressPct)} percent funded`}
        />
        {onPacePct !== undefined && (
          <p className="mt-2 text-xs leading-5 text-text-tertiary tabular-nums">
            {progressPct >= onPacePct ? (
              <span style={{ color: colors.appText.green }}>
                {Math.round(progressPct - onPacePct)}% ahead of pace
              </span>
            ) : (
              <span style={{ color: colors.appText.orange }}>
                {Math.round(onPacePct - progressPct)}% behind pace
              </span>
            )}
            <span> &middot; should be {Math.round(onPacePct)}% by now</span>
          </p>
        )}
      </div>

      <GoalProjections goal={goal} projection={projection} avgMonthlySavings={avgMonthlySavings} />

      {goal.notes && <p className="mt-3 break-words text-pretty text-sm leading-6 text-text-tertiary">{goal.notes}</p>}
      <div className="pt-4">
        <GoalCardActions goal={goal} effectiveAmount={effectiveAmount} {...actions} />
      </div>
    </div>
  )
}
