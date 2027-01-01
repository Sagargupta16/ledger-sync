import { useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'

import { chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { ROUTES } from '@/constants'
import { monthlyAggregationOptions } from '@/hooks/api/useAnalytics'
import { useLedgerDay } from '@/hooks/api/useSafeToSpend'
import { cn } from '@/lib/cn'
import { addMonthsToMonthKey, formatMonthKey, isPartialMonth, monthKeysBetween } from '@/lib/dateUtils'
import { formatCurrencyCompact, formatPercent, percentChange } from '@/lib/formatters'
import { pageStatus } from '@/lib/queryStatus'
import { useMotionStore } from '@/store/motionStore'

import Tile from './Tile'

const MONTHS_SHOWN = 12
/** A month with no spending still gets a sliver, so its bar can be pointed at. */
const MIN_BAR_PCT = 2

function comparison(spend: number, previous: number | undefined, month: string): string {
  if (isPartialMonth(month)) return 'so far'
  const change = previous === undefined ? null : percentChange(spend, previous)
  if (change === null) return ''
  const before = formatMonthKey(addMonthsToMonthKey(month, -1), { month: 'short' })
  if (Math.round(change) === 0) return `same as ${before}`
  return `${formatPercent(Math.abs(change), false, 0)} ${change < 0 ? 'less' : 'more'} than ${before}`
}

/** The month in progress is striped and fainter: its bar is not finished. */
function barClass(partial: boolean, active: boolean): string {
  if (partial) return cn('hatched bg-app-blue/15', active ? 'text-app-blue/80' : 'text-app-blue/50 group-hover:text-app-blue/80')
  return active ? 'bg-app-blue' : 'bg-app-blue/50 group-hover:bg-app-blue/75'
}

/** Twelve months of spending; pointing at or tapping a bar puts it in the headline. */
export default function SpendTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const today = useLedgerDay()
  const lastMonth = today.slice(0, 7)
  const firstMonth = addMonthsToMonthKey(lastMonth, 1 - MONTHS_SHOWN)
  const query = useQuery(monthlyAggregationOptions({ start_date: `${firstMonth}-01`, end_date: today }))
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const [picked, setPicked] = useState<string | null>(null)
  const [pointed, setPointed] = useState<string | null>(null)

  const months = useMemo(
    () => monthKeysBetween(firstMonth, lastMonth).map((month) => ({
      month,
      // The API returns expense as a negative; bars need magnitude.
      spend: Math.abs(query.data?.[month]?.expense ?? 0),
    })),
    [query.data, firstMonth, lastMonth],
  )
  const highest = Math.max(...months.map((row) => row.spend), 1)
  // Until this month has spending, the last finished one leads.
  const leading = months[months.length - 1].spend > 0 ? lastMonth : addMonthsToMonthKey(lastMonth, -1)
  const shownMonth = pointed ?? picked ?? leading
  const at = Math.max(0, months.findIndex((row) => row.month === shownMonth))
  const shown = months[at]
  const versus = comparison(shown.spend, months[at - 1]?.spend, shown.month)

  return (
    <Tile
      title="Spending"
      to={ROUTES.SPENDING_ANALYSIS}
      period="Last 12 months"
      index={index}
      className={className}
      tone="ink"
      status={pageStatus([query])}
    >
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
        <span className="ledger-figure text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
          {formatCurrencyCompact(shown.spend)}
        </span>
        <span className="text-xs text-muted-foreground">
          {formatMonthKey(shown.month)}{' '}
          {versus && <span className="ml-1 whitespace-nowrap rounded-full bg-[var(--overlay-4)] px-2.5 py-1 font-medium text-foreground">{versus}</span>}
        </span>
      </p>
      <div
        className="mt-4 grid min-h-40 flex-1 grid-cols-12 gap-1.5 sm:gap-2.5"
        onPointerLeave={() => setPointed(null)}
      >
        {months.map(({ month, spend }, i) => {
          const active = month === shown.month
          return (
            <button
              key={month}
              type="button"
              data-compact-control="true"
              aria-pressed={active}
              aria-label={`${formatMonthKey(month)}: ${formatCurrencyCompact(spend)}${isPartialMonth(month) ? ' so far' : ''}`}
              onClick={() => setPicked(month)}
              onFocus={() => setPicked(month)}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPointed(month) }}
              className="group flex min-w-0 flex-col gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              {/* A capsule track; the fill slides up inside it, so its round end never stretches. */}
              <span className="relative block w-full flex-1 overflow-hidden rounded-full bg-[var(--overlay-2)]">
                <motion.span
                  className={cn(
                    'absolute inset-x-0 bottom-0 block rounded-full transition-colors duration-150',
                    barClass(isPartialMonth(month), active),
                  )}
                  style={{ height: `${Math.max(MIN_BAR_PCT, (spend / highest) * 100)}%` }}
                  initial={reduced ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  transition={chartTransition('bar', !reduced, staggerDelay(i, months.length))}
                />
              </span>
              <span className={cn('text-center text-[11px] leading-none', active ? 'font-medium text-foreground' : 'text-text-tertiary')}>
                {formatMonthKey(month, { month: 'narrow' })}
              </span>
            </button>
          )
        })}
      </div>
    </Tile>
  )
}
