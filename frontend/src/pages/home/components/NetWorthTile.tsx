import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'

import { SAMPLE_NET_WORTH, SAMPLE_NET_WORTH_GROWTH, formatInr, formatPercent } from '../sampleData'
import { CountUp } from './CountUp'
import { curvePath } from './curvePath'

const LATEST = SAMPLE_NET_WORTH.at(-1) ?? 0
const LINE = curvePath(SAMPLE_NET_WORTH, 200, 70, 8)

interface TileProps {
  readonly show: boolean
  readonly reduce: boolean
}

/** Net worth over the sample months: one figure on a rising curve. */
export function NetWorthTile({ show, reduce }: TileProps) {
  return (
    <div className="ledger-panel fill-blue relative flex h-full min-h-52 flex-col overflow-hidden">
      <div className="p-panel">
        <p className="text-sm font-medium">Net worth</p>
        <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
          <span className="sr-only">{formatInr(LATEST)}</span>
          <span aria-hidden="true" data-countup="">
            <CountUp value={show ? LATEST : 0} format={formatInr} />
          </span>
        </p>
        <p className="mt-1 text-sm">+{formatPercent(SAMPLE_NET_WORTH_GROWTH)} since April</p>
      </div>
      <motion.svg
        viewBox="0 0 200 70"
        preserveAspectRatio="none"
        className="mt-auto h-20 w-full"
        aria-hidden="true"
        initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }}
        animate={{ clipPath: show ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }}
        transition={{ delay: 0.4, duration: 1.3, ease: EASING.cinematic }}
      >
        <path d={`${LINE}V70H0Z`} fill="var(--overlay-3)" />
        <path
          d={LINE}
          fill="none"
          stroke="var(--fill-ink)"
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </motion.svg>
    </div>
  )
}
