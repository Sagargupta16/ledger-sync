import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'

import { SAMPLE_SIP, formatLakh } from '../sampleData'
import { curvePath } from './curvePath'

const WIDTH = 400
const HEIGHT = 150
const LAST = SAMPLE_SIP.at(-1) ?? SAMPLE_SIP[0]
const VALUE = curvePath(SAMPLE_SIP.map((point) => point.value), WIDTH, HEIGHT, 3, 0)
// Both lines share the value's scale, so the paid-in line is drawn on it.
const paidTop = HEIGHT - 3 - (LAST.invested / LAST.value) * (HEIGHT - 6)

const SUMMARY = `${formatLakh(LAST.invested)} paid in over ${LAST.year} years grows to ${formatLakh(LAST.value)} at an assumed 12% a year.`

interface GrowthAreaProps {
  readonly show: boolean
  readonly reduce: boolean
  readonly className?: string
}

/** A monthly SIP over 15 years: paid in below, growth above. */
export function GrowthArea({ show, reduce, className = 'h-36' }: GrowthAreaProps) {
  const shown = show ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)'
  return (
    <div>
      <motion.svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={SUMMARY}
        className={`block w-full ${className}`}
        initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }}
        animate={{ clipPath: shown }}
        transition={{ duration: 1.3, ease: EASING.cinematic }}
      >
        <path d={`${VALUE}V${HEIGHT}H0Z`} fill="var(--color-app-blue)" fillOpacity={0.28} />
        <path d={`M0 ${HEIGHT}L${WIDTH} ${paidTop}V${HEIGHT}Z`} fill="var(--color-app-blue)" />
        <path d={VALUE} fill="none" stroke="var(--color-app-blue)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      </motion.svg>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {[
          { label: 'Paid in', value: LAST.invested, opacity: 1 },
          { label: 'Growth', value: LAST.value - LAST.invested, opacity: 0.35 },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full bg-app-blue" style={{ opacity: item.opacity }} aria-hidden="true" />
              {item.label}
            </dt>
            <dd className="font-semibold tabular-nums text-foreground">{formatLakh(item.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
