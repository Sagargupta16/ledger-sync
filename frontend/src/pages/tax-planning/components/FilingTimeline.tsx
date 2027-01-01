import { Fragment } from 'react'

import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { cn } from '@/lib/cn'
import { inclusiveDaySpan } from '@/lib/dateUtils'
import { formatDate } from '@/lib/formatters'
import { daysFromToday } from '@/lib/tax/advanceTax'
import type { FilingDeadline } from '@/lib/tax/filingDeadlines'
import { useMotionStore } from '@/store/motionStore'

const SOON_DAYS = 30

function statusOf(days: number): { text: string; chip: string; dot: string } {
  const muted = 'bg-[var(--overlay-3)] text-muted-foreground'
  if (days < 0) return { text: 'Closed', chip: muted, dot: 'bg-[var(--chart-neutral)]' }
  const soon = days <= SOON_DAYS
  const chip = soon ? 'bg-app-orange/15 text-app-orange' : 'bg-app-blue/15 text-app-blue'
  const dot = soon ? 'bg-app-orange' : 'bg-app-blue'
  if (days === 0) return { text: 'Today', chip, dot }
  return { text: `${days} ${days === 1 ? 'day' : 'days'} left`, chip, dot }
}

const DOT = 'grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums text-[var(--color-card)] ring-4 ring-[var(--color-card)]'

/** Joins a phone row's dot to the next row's; the dots' rings cut it clear. */
const RAIL = 'absolute -bottom-5 left-3.25 top-3 w-0.5 bg-[var(--overlay-5)]'

interface FilingTimelineProps {
  readonly deadlines: readonly FilingDeadline[]
  readonly today: string
  /** First day of the line: the day after the tax year ends, when filing opens. */
  readonly opens: string
  readonly label: string
}

/**
 * The deadlines on one line to scale, with today marked and each numbered dot
 * explained below it. Phones run the same numbered dots down the left side.
 */
export default function FilingTimeline({ deadlines, today, opens, label }: FilingTimelineProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const start = today < opens ? today : opens
  const end = deadlines.at(-1)?.date ?? opens
  const span = Math.max(1, inclusiveDaySpan(start, end) - 1)
  const at = (date: string) => ((inclusiveDaySpan(start, date) - 1) / span) * 100
  const isPast = today > end
  const todayAt = isPast ? 100 : at(today)
  /** Where today falls in the list: before the first date that is still open. */
  const open = deadlines.findIndex((deadline) => deadline.date >= today)

  return (
    <div className="mt-4">
      <div aria-hidden="true" className="relative mx-12 mb-4 hidden h-24 sm:block">
        <div className="absolute inset-x-0 top-11 h-1.5 rounded-full bg-[var(--overlay-5)]">
          <motion.div
            className="h-full rounded-full bg-[var(--chart-neutral)]"
            initial={reduced ? false : { width: '0%' }}
            animate={{ width: `${todayAt}%` }}
            transition={chartTransition('area', !reduced)}
          />
        </div>
        {/* Under the dots, so a deadline a day away keeps its number. */}
        {!isPast && (
          <div className="absolute top-9 flex -translate-x-1/2 flex-col items-center" style={{ left: `${todayAt}%` }}>
            <span className="h-9 w-0.5 rounded-full bg-foreground" />
            <span className="mt-1 whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background">Today</span>
          </div>
        )}
        {deadlines.map((deadline, index) => (
          <div key={deadline.key} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${at(deadline.date)}%` }}>
            <span className="mb-2 whitespace-nowrap text-sm font-semibold leading-6 tabular-nums text-foreground">{formatDate(deadline.date)}</span>
            <motion.span
              className={cn(DOT, statusOf(daysFromToday(today, deadline.date)).dot)}
              initial={reduced ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={chartTransition('update', !reduced, 0.2 + index * 0.15)}
            >
              {index + 1}
            </motion.span>
          </div>
        ))}
      </div>

      <ol className="sm:grid sm:grid-cols-3 sm:gap-6" aria-label={label}>
        {deadlines.map((deadline, index) => {
          const status = statusOf(daysFromToday(today, deadline.date))
          return (
            <Fragment key={deadline.key}>
              {index === open && (
                <li aria-hidden="true" className="relative mb-5 flex items-center gap-3 sm:hidden">
                  <span className={RAIL} />
                  <span className="relative grid w-7 place-items-center"><span className="size-3 rounded-full bg-foreground ring-4 ring-[var(--color-card)]" /></span>
                  <span className="text-xs font-medium text-foreground">Today, {formatDate(today)}</span>
                </li>
              )}
              <li className="relative mb-5 flex gap-3 last:mb-0 sm:mb-0">
                {index < deadlines.length - 1 && <span aria-hidden="true" className={cn(RAIL, 'sm:hidden')} />}
                <span aria-hidden="true" className={cn(DOT, 'relative', status.dot)}>{index + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-7 text-foreground">{deadline.label}</p>
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <time dateTime={deadline.date} className="text-sm font-semibold tabular-nums text-foreground">{formatDate(deadline.date)}</time>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.chip}`}>{status.text}</span>
                    <span className="text-xs text-muted-foreground">{deadline.basis}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{deadline.note}</p>
                </div>
              </li>
            </Fragment>
          )
        })}
      </ol>
    </div>
  )
}
