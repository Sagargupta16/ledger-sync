import { motion } from 'motion/react'

import { chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { colors, type MetricColor } from '@/constants/colors'
import { useAnimatedValue } from '@/hooks/useAnimatedValue'
import { useMotionStore } from '@/store/motionStore'

import { formatRunShare, litDots } from '../monteCarloFormat'

interface SuccessRateCardProps {
  /** 0 to 1. */
  readonly rate: number
  readonly color: MetricColor
  readonly note: string
  /** What the rate means, as a hover title. */
  readonly info: string
}

const DOTS = Array.from({ length: 100 }, (_, index) => index)
const STEP = 12

/** The success rate beside 100 lifetimes as dots, lit where the money lasts. */
export default function SuccessRateCard({ rate, color, note, info }: SuccessRateCardProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const value = formatRunShare(rate)
  const shown = useAnimatedValue(value)
  const lit = litDots(rate)
  return (
    <div className="metric-card ledger-panel ink-surface flex h-full min-w-0 items-center justify-between gap-4 p-panel">
      <div className="flex min-w-0 flex-col gap-2 self-stretch">
        <h3 className="text-xs font-medium leading-5 text-muted-foreground" title={info}>Success rate</h3>
        <motion.output className="metric-value metric-value-hero ledger-figure block font-semibold leading-tight tracking-tight text-foreground" aria-live="polite">
          {shown}
        </motion.output>
        <p className="text-pretty text-xs leading-5 text-text-tertiary">{note}</p>
        <p className="mt-auto text-pretty text-xs leading-5 text-text-tertiary">Each dot is 1 lifetime in 100</p>
      </div>
      <svg
        role="img"
        aria-label={`${lit} of 100 dots lit: the money lasts in ${value} of simulated lifetimes`}
        viewBox={`0 0 ${STEP * 10} ${STEP * 10}`}
        className="size-32 shrink-0 sm:size-36"
      >
        {DOTS.map((index) => (
          <motion.circle
            key={index}
            cx={(index % 10) * STEP + STEP / 2}
            cy={Math.floor(index / 10) * STEP + STEP / 2}
            r={4.25}
            style={{ fill: index < lit ? colors.app[color] : 'var(--overlay-5)' }}
            className="transition-colors duration-300"
            initial={reduced ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={chartTransition('update', !reduced, staggerDelay(index, DOTS.length))}
          />
        ))}
      </svg>
    </div>
  )
}
