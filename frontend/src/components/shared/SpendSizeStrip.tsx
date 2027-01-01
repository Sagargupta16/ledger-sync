import { motion } from 'motion/react'

import { CHART_MOTION, chartTransition } from '@/components/charts/chartMotion'
import { colors } from '@/constants/colors'
import { formatSkewFactor } from '@/lib/distribution'
import { useMotionStore } from '@/store/motionStore'

import type { InsightDescriptor } from './quickInsightsData'
import SignalPanel from './SignalPanel'
import type { SpendingShape } from './useInsightGroups'

/** Median, mean and biggest spend as dots on one log line, where each tick is ten times the last. */
export default function SpendSizeStrip({ items, spending }: Readonly<{
  items: readonly InsightDescriptor[]
  spending: SpendingShape
}>) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const [lead] = items
  const marks: Record<string, { name: string; amount: number; fill: string; note: string }> = {
    'Median Transaction': { name: 'Median', amount: spending.median, fill: colors.app.blue, note: 'The typical spend' },
    'Avg Transaction': {
      name: 'Mean', amount: spending.mean, fill: colors.app.orange, note: `${formatSkewFactor(spending.mean / spending.median)} the median`,
    },
    'Biggest Transaction': {
      name: 'Biggest', amount: spending.biggest, fill: colors.app.red,
      note: items.find((item) => item.title === 'Biggest Transaction')?.subtitle ?? '',
    },
  }
  const low = Math.floor(Math.log10(spending.median))
  const high = Math.max(low + 1, Math.ceil(Math.log10(Math.max(spending.median, spending.mean, spending.biggest))))
  const place = (log: number) => `${((log - low) / (high - low)) * 100}%`
  const ticks = Array.from({ length: high - low + 1 }, (_, i) => low + i)

  return (
    <SignalPanel title={lead.title} value={lead.value} index={1}>
      <div aria-hidden="true" className="relative mx-2 h-6">
        <motion.span
          className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 origin-left rounded-full bg-[var(--overlay-5)]"
          initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={chartTransition('area', !reduced)}
        />
        {ticks.map((tick) => (
          <span key={tick} className="absolute inset-y-1 w-px bg-[var(--hairline-3)]" style={{ left: place(tick) }} />
        ))}
        {items.map(({ title }, i) => (
          <span key={title} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: place(Math.log10(marks[title].amount)) }}>
            <motion.span
              className="block size-4 rounded-full border-2 border-[var(--color-surface-1)]"
              style={{ backgroundColor: marks[title].fill }}
              initial={reduced ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={chartTransition('update', !reduced, CHART_MOTION.hover * (i + 1))}
            />
          </span>
        ))}
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-x-3 gap-y-2 text-xs text-muted-foreground">
        {items.map((item) => {
          const { name, fill, note } = marks[item.title]
          return (
            <div key={item.title} className="min-w-0">
              <dt className="flex items-center gap-1.5">
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: fill }} />
                {name}
              </dt>
              {item !== lead && <dd className="mt-0.5 text-sm font-medium tabular-nums text-foreground">{item.value}</dd>}
              <dd className="mt-0.5 leading-4 [overflow-wrap:anywhere]">{note}</dd>
            </div>
          )
        })}
      </dl>
      <p className="text-xs text-text-tertiary">Each tick is ten times the one before.</p>
    </SignalPanel>
  )
}
