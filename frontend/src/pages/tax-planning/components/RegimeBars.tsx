import type { ReactNode } from 'react'

import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { Money } from '@/components/ui'
import { formatCurrencyShort } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

/** Below this share of the track the saving is written beside the tax: the gap is too narrow for it on a phone. */
const LABEL_IN_GAP = 30

export interface RegimeBar {
  readonly name: string
  readonly tax: number
  /** Background class: the colour this regime also has in the effective-rate chart. */
  readonly fill: string
  readonly isBetter: boolean
  /** Effective rate and standard deduction under the bar. */
  readonly detail: ReactNode
}

interface RegimeBarsProps {
  readonly regimes: readonly RegimeBar[]
  readonly saving: number
}

/** Both regimes' tax on one scale; the dashed stretch after the shorter bar is the saving. */
export default function RegimeBars({ regimes, saving }: RegimeBarsProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const longest = Math.max(...regimes.map((regime) => regime.tax))
  const label = `Saves ${formatCurrencyShort(saving)}`

  return (
    <ul className="space-y-5" aria-label="Estimated tax by regime">
      {regimes.map(({ name, tax, fill, isBetter, detail }) => {
        const share = longest > 0 ? (tax / longest) * 100 : 0
        const inGap = 100 - share >= LABEL_IN_GAP
        return (
          <li key={name}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                {name}
                {isBetter && (
                  <span className="rounded-full bg-app-green/20 px-2 py-0.5 text-caption font-semibold text-app-green">
                    Better
                  </span>
                )}
              </span>
              <span className="flex items-baseline gap-2">
                {isBetter && !inGap && share < 100 && (
                  <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-app-green">{label}</span>
                )}
                <Money value={tax} bold className="text-xl" />
              </span>
            </div>
            <div aria-hidden="true" className="flex h-10 gap-1 rounded-full bg-[var(--overlay-2)]">
              <motion.div
                className={`h-full min-w-0 shrink-0 rounded-full ${fill}`}
                initial={reduced ? false : { width: '0%' }}
                animate={{ width: `${share}%` }}
                transition={chartTransition('bar', !reduced)}
              />
              {isBetter && share < 100 && (
                <div className="flex min-w-0 flex-1 items-center justify-center rounded-full border-2 border-dashed border-app-green/60">
                  {inGap && <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-app-green">{label}</span>}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">{detail}</div>
          </li>
        )
      })}
    </ul>
  )
}
