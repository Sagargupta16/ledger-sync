import type { ReactNode } from 'react'

import { motion } from 'motion/react'

import { DURATION, EASING } from '@/constants/animations'
import { readable } from '@/constants/colors'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

const TONES = { ink: 'ink-surface', blue: 'fill-blue', amber: 'fill-amber' } as const

interface StatTilesProps {
  /** Accessible name of the set, e.g. "Spending summary". */
  readonly label: string
  /** Wide-screen columns; phones always get two, with a lone last tile across both. */
  readonly className?: string
  readonly children: ReactNode
}

/** A page's headline figures as a row of cards, the first usually filled. */
export function StatTiles({ label, className, children }: StatTilesProps) {
  return (
    <dl aria-label={label} className={cn('tile-row', className)}>
      {children}
    </dl>
  )
}

interface StatTileProps {
  readonly label: ReactNode
  readonly value: ReactNode
  /** One line under the figure. */
  readonly note?: ReactNode
  /** Drawn in a round tint at the corner; takes `color`. */
  readonly icon?: ReactNode
  /** A `colors.*` var() for the icon. */
  readonly color?: string
  /** Text colour class for the figure, when its sign or state carries meaning. */
  readonly valueClass?: string
  /** A solid fill. One per row. */
  readonly tone?: keyof typeof TONES
  /** Place in the row, for the staggered entrance. */
  readonly index?: number
  readonly className?: string
  /** A small picture under the figure: a sparkline, a progress bar. */
  readonly children?: ReactNode
}

export function StatTile({
  label, value, note, icon, color = 'currentColor', valueClass, tone, index = 0, className, children,
}: StatTileProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduced ? { duration: 0 } : { duration: DURATION.default, ease: EASING.cinematic, delay: index * 0.05 }}
      className={cn('metric-card ledger-panel flex min-w-0 flex-col p-panel', tone && TONES[tone], className)}
    >
      <dt className="mb-2 flex min-h-8 items-start justify-between gap-2 text-xs font-medium leading-5 text-muted-foreground">
        <span className="min-w-0 text-pretty [overflow-wrap:anywhere]">{label}</span>
        {icon && (
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full [&>svg]:size-4"
            style={{ color: readable(color), backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)` }}
          >
            {icon}
          </span>
        )}
      </dt>
      <dd className={cn('metric-value ledger-figure min-w-0 font-semibold leading-tight tracking-tight text-foreground [overflow-wrap:anywhere]', tone && 'metric-value-hero', valueClass)}>
        {value}
      </dd>
      {note && <dd className="mt-1.5 text-pretty text-xs leading-5 text-text-tertiary">{note}</dd>}
      {children && <dd className="mt-auto pt-3">{children}</dd>}
    </motion.div>
  )
}
