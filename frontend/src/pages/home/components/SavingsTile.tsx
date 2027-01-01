import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'

import { SAMPLE_MONTH_LABEL, SAMPLE_SAVINGS_RATE, formatPercent } from '../sampleData'
import { CountUp } from './CountUp'

interface TileProps {
  readonly show: boolean
  readonly reduce: boolean
}

/** Share of the month's income kept, as a ring. */
export function SavingsTile({ show, reduce }: TileProps) {
  return (
    <div className="ledger-panel fill-amber flex h-full min-h-52 flex-col p-panel">
      <p className="text-sm font-medium">Kept in {SAMPLE_MONTH_LABEL}</p>
      <div className="relative m-auto size-32 sm:size-36">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          <circle cx={60} cy={60} r={50} fill="none" stroke="var(--overlay-3)" strokeWidth={16} />
          <motion.circle
            cx={60}
            cy={60}
            r={50}
            fill="none"
            stroke="var(--fill-ink)"
            strokeWidth={16}
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: show ? SAMPLE_SAVINGS_RATE / 100 : 0 }}
            transition={{ delay: 0.4, duration: 1.3, ease: EASING.cinematic }}
          />
        </svg>
        <p className="absolute inset-0 grid place-items-center text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
          <span>
            <span className="sr-only">{formatPercent(SAMPLE_SAVINGS_RATE)} of income</span>
            <span aria-hidden="true" data-countup="">
              <CountUp value={show ? SAMPLE_SAVINGS_RATE : 0} format={formatPercent} />
            </span>
          </span>
        </p>
      </div>
    </div>
  )
}
