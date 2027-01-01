import { useState } from 'react'

import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import CircularProgress from '@/components/shared/CircularProgress'
import { DISCLOSURE_TRANSITION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { formatMonthKey } from '@/lib/dateUtils'
import { formatCurrencyCompact } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import { goalTypeColor } from '../constants'
import type { GoalProjection } from '../types'
import type { GoalCardActionsProps } from './GoalCardActions'
import GoalDetails from './GoalDetails'

/**
 * A goal as a ring: how full it is, what is left and whether it is on time.
 * Opening it takes the whole row for the figures, the projection and the edits.
 */
export default function GoalCard({
  goal,
  effectiveAmount,
  projection,
  avgMonthlySavings,
  ...actions
}: Readonly<GoalCardActionsProps & {
  projection: GoalProjection
  avgMonthlySavings: number | null
}>) {
  const reduceMotion = useMotionStore((state) => state.mode === 'reduced')
  const [opened, setOpened] = useState(false)
  // An edit in progress is never folded away.
  const isEditing = actions.isEditing || actions.isEditingDetails
  const isOpen = opened || isEditing
  const progressPct = goal.target_amount > 0 ? (effectiveAmount / goal.target_amount) * 100 : 0
  const remaining = Math.max(0, goal.target_amount - effectiveAmount)
  const detailsId = `goal-${goal.id}-details`

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35, ease: EASING.cinematic }}
      className={cn('@container/goal ledger-panel min-w-0 p-panel', isOpen && 'col-span-full')}
    >
      <div className={cn('relative flex gap-3', isOpen ? 'flex-row items-center' : 'flex-col items-center text-center')}>
        <div className="relative flex shrink-0 items-center justify-center">
          {/* var() token: follows a theme toggle; unknown goal types get the neutral fallback. */}
          <CircularProgress progress={progressPct} color={goalTypeColor(goal.goal_type)} size={108} strokeWidth={9} />
          <span className="absolute text-xl font-semibold tracking-tight text-foreground tabular-nums">
            {Math.round(progressPct)}%
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-balance break-words text-sm font-semibold leading-5 text-foreground">{goal.name}</h4>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground tabular-nums">
            {remaining > 0 ? `${formatCurrencyCompact(remaining)} left` : 'Fully funded'}
            {goal.target_date && ` \u00b7 ${formatMonthKey(goal.target_date)}`}
          </p>
          <p className="text-xs font-medium leading-5" style={{ color: projection.statusColor }}>{projection.statusLabel}</p>
        </div>
        <ChevronDown
          aria-hidden="true"
          className={cn('size-4 shrink-0 text-text-tertiary transition-transform duration-200', isOpen ? 'rotate-180' : 'absolute right-0 top-0')}
        />
        <button
          type="button"
          aria-label={`Details of ${goal.name}`}
          aria-expanded={isOpen}
          aria-controls={detailsId}
          disabled={isEditing}
          onClick={() => setOpened((open) => !open)}
          className="absolute -inset-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        />
      </div>

      <div id={detailsId}>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div {...DISCLOSURE_TRANSITION} layoutDependency={isOpen}>
              <GoalDetails
                goal={goal}
                effectiveAmount={effectiveAmount}
                projection={projection}
                avgMonthlySavings={avgMonthlySavings}
                {...actions}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
