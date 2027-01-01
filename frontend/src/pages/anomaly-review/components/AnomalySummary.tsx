import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { Money } from '@/components/ui'
import { cssVar } from '@/constants/colors'
import { useMotionStore } from '@/store/motionStore'
import { getActiveLocale } from '@/lib/formatters'

import { SEVERITY_LABELS, SEVERITY_STYLES } from '../constants'
import type { AnomalySummaryCounts } from '../types'

interface Props {
  summary: AnomalySummaryCounts
}

/** How many findings wait and how serious they are, as one bar, and what flagged fees cost in total. */
export default function AnomalySummary({ summary }: Readonly<Props>) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const { high, medium, total, fees } = summary
  // Rows the backend graded as something other than high/medium. Zero today, but
  // the severity column is free text, so folding them into the bar keeps the
  // segment widths honest instead of leaving a gap that reads as missing data.
  const other = Math.max(0, total - high - medium)
  const parts = [
    { label: SEVERITY_LABELS.high, count: high, fill: SEVERITY_STYLES.high.iconColor },
    { label: SEVERITY_LABELS.medium, count: medium, fill: SEVERITY_STYLES.medium.iconColor },
    { label: 'Other', count: other, fill: cssVar('--chart-neutral') },
  ].filter((part) => part.count > 0)

  return (
    <>
      {total > 0 && (
        <section aria-label="Findings by severity" className="ledger-panel ink-surface space-y-4 p-panel">
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="text-4xl font-semibold leading-tight tracking-tight text-foreground tabular-nums">{total}</span>
            {parts.map(({ label, count, fill }) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: fill }} aria-hidden="true" />
                <span className="font-medium text-foreground tabular-nums">{count.toLocaleString(getActiveLocale())}</span> {label.toLowerCase()}
              </span>
            ))}
          </p>
          <motion.div
            aria-hidden="true"
            className="flex h-3 w-full gap-1"
            initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={chartTransition('area', !reduced)}
          >
            {parts.map(({ label, count, fill }) => (
              <span key={label} className="h-full rounded-full" style={{ width: `${(count / total) * 100}%`, backgroundColor: fill }} />
            ))}
          </motion.div>
        </section>
      )}

      {fees.count > 0 && (
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <Money value={fees.total} className="text-app-red" />
          <span>
            in fees and card interest across {fees.count.toLocaleString(getActiveLocale())} {fees.count === 1 ? 'charge' : 'charges'}
          </span>
        </p>
      )}
    </>
  )
}
