import { motion } from 'motion/react'

import { DURATION, fadeUpWithDelay } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

interface SummaryCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  /** Tailwind class for the icon foreground color (e.g. 'text-app-green'). */
  colorClass: string
  /** Tailwind class for the icon background tint (e.g. 'bg-app-green/15'). */
  bgClass: string
  /** Stagger delay for the entrance animation. */
  delay: number
  /** The row's one filled card. */
  tone?: 'ink'
}

/**
 * Compact icon + label + value card. Used by the bill-calendar and
 * subscription-tracker pages for the row of top-of-page summary metrics.
 *
 * Distinct from ``MetricCard`` (in shared/) which carries change badges,
 * subtitles, and an animated number; this version is intentionally
 * static for "headline figures" without trend overlays.
 */
export default function SummaryCard({
  icon: Icon,
  label,
  value,
  colorClass,
  bgClass,
  delay,
  tone,
}: Readonly<SummaryCardProps>) {
  const reduceMotion = useMotionStore((state) => state.mode === 'reduced')
  const entrance = fadeUpWithDelay(delay)
  return (
    <motion.div
      {...entrance}
      initial={reduceMotion ? false : entrance.initial}
      transition={{
        ...entrance.transition,
        delay: reduceMotion ? 0 : entrance.transition.delay,
        duration: reduceMotion ? 0 : DURATION.quick,
      }}
      className={cn('metric-card ledger-panel flex h-full min-w-0 flex-col gap-2 p-panel', tone && 'ink-surface')}
    >
      <div className="flex min-h-8 min-w-0 flex-row-reverse items-start justify-between gap-2">
        <span
          aria-hidden="true"
          className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', bgClass)}
        >
          <Icon className={cn('size-4', colorClass)} />
        </span>
        <p className="min-w-0 text-pretty text-xs font-medium leading-5 text-muted-foreground [overflow-wrap:anywhere]">
          {label}
        </p>
      </div>
      <p
        className="metric-value ledger-figure min-w-0 max-w-full whitespace-normal font-semibold leading-tight tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere]"
        title={value}
      >
        {value}
      </p>
    </motion.div>
  )
}
