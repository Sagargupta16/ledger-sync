import { motion } from 'motion/react'

import { chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { colors } from '@/constants/colors'
import { cn } from '@/lib/cn'
import type { FIREResult } from '@/lib/fireCalculator'
import { formatCurrency, formatCurrencyShort } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

interface FireVariantsProps {
  readonly result: FIREResult
  readonly baristaMonthlyIncome: number
  /** Net worth the plan starts from; the line is left out at 0, which also means "not loaded". */
  readonly currentPortfolio: number
}

/** Right inset of the scale, so the amount after the longest bar has room. */
const PLOT = 'absolute inset-y-0 left-0 right-16'

/** Keeps the "You today" text inside the card when the line is near either end. */
function labelShift(share: number): string {
  if (share < 15) return 'translateX(0)'
  return share > 80 ? 'translateX(-100%)' : 'translateX(-50%)'
}

/** The four targets as bars on one scale, each with its amount, crossed by a line at today's portfolio. */
export default function FireVariants({ result, baristaMonthlyIncome, currentPortfolio }: FireVariantsProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  // Without part-time income this target equals Standard, so its bar stays an outline.
  const isBaristaSet = baristaMonthlyIncome > 0
  const tiers = [
    { name: 'Lean', note: 'essentials only (60%)', corpus: result.leanFIRE, color: colors.app.green },
    {
      name: 'Barista',
      note: isBaristaSet ? `${formatCurrencyShort(baristaMonthlyIncome)}/mo part-time` : 'set part-time income below',
      corpus: result.baristaFIRE,
      color: colors.app.teal,
      isGhost: !isBaristaSet,
    },
    { name: 'Standard', note: 'current lifestyle', corpus: result.fireNumber, color: colors.app.blue },
    { name: 'Fat', note: '2x with buffer', corpus: result.fatFIRE, color: colors.app.purple },
  ]
  const longest = Math.max(currentPortfolio, ...tiers.map((tier) => tier.corpus))
  const shareOf = (value: number) => (longest > 0 ? (Math.max(0, value) / longest) * 100 : 0)
  const today = currentPortfolio > 0 ? shareOf(currentPortfolio) : null

  return (
    <div>
      {today !== null && (
        <div className="sm:pl-60">
          <div className="relative mb-2 h-5">
            <div className={PLOT}>
              <p className="absolute w-max text-xs font-medium text-muted-foreground" style={{ left: `${today}%`, transform: labelShift(today) }}>
                You today <span className="font-semibold tabular-nums text-foreground">{formatCurrencyShort(currentPortfolio)}</span>
              </p>
            </div>
          </div>
        </div>
      )}
      <ul className="space-y-3" aria-label="Corpus needed for each FIRE variant">
        {tiers.map(({ name, note, corpus, color, isGhost = false }, index) => (
          <li key={name} className="sm:grid sm:grid-cols-[15rem_minmax(0,1fr)] sm:items-center">
            <p className="mb-1.5 text-xs text-muted-foreground sm:mb-0 sm:pr-4">
              <span className="text-sm font-medium text-foreground">{name}</span> · {note}
            </p>
            <div className="relative h-9">
              <div className={PLOT}>
                <motion.div
                  className={cn('h-full rounded-full', isGhost && 'border border-dashed')}
                  style={isGhost ? { borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` } : { backgroundColor: color }}
                  initial={reduced ? false : { width: '0%' }}
                  animate={{ width: `${shareOf(corpus)}%` }}
                  transition={chartTransition('bar', !reduced, staggerDelay(index, tiers.length))}
                />
                {today !== null && (
                  <span aria-hidden="true" className="absolute inset-y-0 w-1 -translate-x-1/2 border-x border-card bg-foreground sm:-inset-y-1.5" style={{ left: `${today}%` }} />
                )}
                <motion.span
                  title={formatCurrency(corpus)}
                  className="absolute top-1/2 ml-1.5 -translate-y-1/2 whitespace-nowrap rounded-full bg-card px-1 text-sm font-semibold tabular-nums text-foreground"
                  initial={reduced ? false : { left: '0%' }}
                  animate={{ left: `${shareOf(corpus)}%` }}
                  transition={chartTransition('bar', !reduced, staggerDelay(index, tiers.length))}
                >
                  {formatCurrencyShort(corpus)}
                </motion.span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
