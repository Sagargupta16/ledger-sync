import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

export interface SplitPart {
  readonly label: string
  /** Same unit as `total`; zero and negative parts are not drawn. */
  readonly value: number
  /** A `colors.*` var() or another CSS colour token. */
  readonly fill: string
}

interface SplitBarProps {
  readonly parts: readonly SplitPart[]
  /** The whole. Left out, the parts add up to it; given, what they leave shows as empty track. */
  readonly total?: number
  /** Bar height in px. */
  readonly height?: number
  /** Accessible name; without one the bar is decoration beside a list that says the same. */
  readonly ariaLabel?: string
  readonly className?: string
}

/** Parts of one whole as rounded segments of a single bar. The caller writes the legend. */
export default function SplitBar({ parts, total, height = 24, ariaLabel, className }: SplitBarProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const drawn = parts.filter((part) => part.value > 0)
  const rest = (total ?? 0) - drawn.reduce((sum, part) => sum + part.value, 0)
  const a11y = ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : { 'aria-hidden': true }

  return (
    <motion.div
      {...a11y}
      className={cn('flex w-full gap-1', className)}
      style={{ height }}
      initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
      animate={{ clipPath: 'inset(0 0% 0 0)' }}
      transition={chartTransition('area', !reduced)}
    >
      {drawn.map(({ label, value, fill }) => (
        <span
          key={label}
          className="h-full min-w-1.5 rounded-full transition-[flex-grow] duration-300"
          style={{ flexGrow: value, flexBasis: 0, backgroundColor: fill }}
        />
      ))}
      {rest > 0 && (
        <span className="h-full rounded-full bg-[var(--overlay-3)] transition-[flex-grow] duration-300" style={{ flexGrow: rest, flexBasis: 0 }} />
      )}
    </motion.div>
  )
}
