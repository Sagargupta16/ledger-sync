import { useRef, useState } from 'react'

import { motion } from 'motion/react'

import { CHART_MOTION, chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { useElementSize } from '@/components/charts/useElementSize'
import { cn } from '@/lib/cn'
import { formatCurrencyCompact, formatCurrencyShort, formatDate } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import { layoutBills, type TimelineBill } from './billsTimelineLayout'

const dayLabel = (key: string) => formatDate(key, { weekday: 'short', day: 'numeric', month: 'short' })

/** Furthest a dot's hit area reaches to each side; a neighbour nearer than twice this shares the gap. */
const REACH = 22

interface BillsTimelineProps {
  readonly bills: readonly TimelineBill[]
  readonly start: string
  readonly end: string
}

/**
 * Upcoming bills on a line from `start` to `end`: a dot per due date, sized by
 * amount. Pointing at or tapping a dot names its bills below; the next due date
 * is named until then.
 */
export default function BillsTimeline({ bills, start, end }: BillsTimelineProps) {
  if (!bills.some((bill) => bill.date >= start && bill.date <= end)) {
    return <p className="py-3 text-xs leading-5 text-muted-foreground">No confirmed or recent recurring bills until {dayLabel(end)}.</p>
  }
  return <Track bills={bills} start={start} end={end} />
}

/** Mounts with at least one stop to draw, because it measures its width on mount. */
function Track({ bills, start, end }: BillsTimelineProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { width } = useElementSize(ref)
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const [picked, setPicked] = useState<string | null>(null)
  const [pointed, setPointed] = useState<string | null>(null)
  const stops = layoutBills(bills, start, end, width)
  const active = stops.find((stop) => stop.date === (pointed ?? picked)) ?? stops[0]

  return (
    <div className="min-w-0">
      <div ref={ref} className="relative h-20" onPointerLeave={() => setPointed(null)}>
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 top-[3.25rem] h-0.5 origin-left rounded-full bg-[var(--overlay-5)]"
          initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={chartTransition('area', !reduced)}
        />
        {width > 0 && stops.map((stop, i) => {
          const isActive = stop === active
          const before = Math.min(REACH, i > 0 ? (stop.x - stops[i - 1].x) / 2 : REACH)
          const after = Math.min(REACH, i < stops.length - 1 ? (stops[i + 1].x - stop.x) / 2 : REACH)
          return (
            <button
              key={stop.date}
              type="button"
              data-compact-control="true"
              aria-pressed={isActive}
              aria-label={`${dayLabel(stop.date)}: ${stop.bills.map((bill) => `${bill.name} ${formatCurrencyCompact(bill.amount)}`).join(', ')}`}
              onClick={() => setPicked(stop.date)}
              onFocus={() => setPicked(stop.date)}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPointed(stop.date) }}
              className={cn(
                'absolute inset-y-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                isActive && 'z-10',
              )}
              style={{ left: stop.x - before, width: before + after }}
            >
              {stop.labelled && (
                <span style={{ left: before }} className={cn('absolute top-1.5 -translate-x-1/2 whitespace-nowrap text-xs tabular-nums transition-colors', isActive ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                  {formatCurrencyShort(stop.total)}
                </span>
              )}
              <span style={{ left: before }} className="absolute top-[3.3125rem] -translate-x-1/2 -translate-y-1/2">
                <motion.span
                  className={cn('block rounded-full border-2 border-[var(--color-surface-1)] transition-colors', isActive ? 'bg-app-blue' : 'bg-[var(--chart-neutral)]')}
                  style={{ width: stop.size, height: stop.size }}
                  initial={reduced ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={reduced ? { duration: 0 } : {
                    type: 'spring', visualDuration: 0.3, bounce: 0.35, delay: CHART_MOTION.hover + staggerDelay(i, stops.length),
                  }}
                />
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex justify-between text-[11px] text-text-tertiary" aria-hidden="true">
        <span>Today</span>
        <span>{dayLabel(end)}</span>
      </div>
      <p className="mt-2 min-h-5 text-xs leading-5 text-muted-foreground" aria-live="polite">
        <span className="font-medium text-foreground">{dayLabel(active.date)}</span>
        {active.bills.map((bill) => ` · ${bill.name} ${formatCurrencyCompact(bill.amount)}`).join('')}
      </p>
    </div>
  )
}
