import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { colors } from '@/constants/colors'
import { useMotionStore } from '@/store/motionStore'

interface ComparisonDumbbellProps {
  readonly valueA: number
  readonly valueB: number
  /** Right end of the scale every row shares. */
  readonly max: number
  /** 'flat' when the change is too small to call. */
  readonly tone: 'good' | 'bad' | 'flat'
  readonly ariaLabel: string
}

const TONES = { good: colors.app.green, bad: colors.app.red, flat: colors.text.tertiary } as const
const DOT = 'absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2'

/** One category on a shared scale: hollow dot for period A, solid dot for B, the change between them. */
export function ComparisonDumbbell({ valueA, valueB, max, tone, ariaLabel }: ComparisonDumbbellProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const at = (value: number) => `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`
  const color = TONES[tone]
  const transition = chartTransition('bar', !reduced)
  const start = at(valueA)
  const end = at(valueB)

  return (
    <div role="img" aria-label={ariaLabel} className="relative h-5 w-44 px-1.5 md:w-full">
      <div className="relative h-full">
        <span className="absolute -inset-x-1.5 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-[var(--overlay-3)]" />
        <motion.span
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full"
          style={{ backgroundColor: color }}
          initial={reduced ? false : { left: start, right: `calc(100% - ${start})` }}
          animate={{ left: valueA <= valueB ? start : end, right: `calc(100% - ${valueA <= valueB ? end : start})` }}
          transition={transition}
        />
        <span className={`${DOT} bg-card`} style={{ left: start, borderColor: color }} />
        <motion.span
          className={DOT}
          style={{ backgroundColor: color, borderColor: color }}
          initial={reduced ? false : { left: start }}
          animate={{ left: end }}
          transition={transition}
        />
      </div>
    </div>
  )
}
