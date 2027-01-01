import { ChevronRight, TrendingUp } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { formatCurrency, formatPercent } from '@/lib/formatters'

import { NO_SAVINGS_GROWTH, PROJECTION_HORIZON_MONTHS, type SavingsGrowth } from '../netWorthCompound'
import type { MilestoneRow } from '../netWorthProjection'
import MilestoneStaircase from './MilestoneStaircase'
import MilestonesTable from './MilestonesTable'

interface MilestonesPanelProps {
  readonly rows: readonly MilestoneRow[]
  readonly currentNetWorth: number
  /** Day `currentNetWorth` is read at and the ETAs count from; null before any history. */
  readonly anchorDate: string | null
  /** Average monthly saving in rupees (the projection's starting slope over cash flows). */
  readonly monthlyGrowth: number
  /** Yearly rate that saving compounds at in the ETAs; omitted or rate 0 is the straight line. */
  readonly savingsGrowth?: SavingsGrowth
}

/** Milestone pace: the headline counts, the staircase, and the full table on demand. */
export default function MilestonesPanel({
  rows,
  currentNetWorth,
  anchorDate,
  monthlyGrowth,
  savingsGrowth = NO_SAVINGS_GROWTH,
}: MilestonesPanelProps) {
  const stableCount = rows.filter((r) => r.stableSince !== null).length
  const reachedCount = rows.filter((r) => r.status === 'achieved').length
  const hasGrowth = monthlyGrowth > 0
  const compounding = hasGrowth && savingsGrowth.rate !== 0

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No milestones yet"
        description="Your first milestone (₹50k net worth) will appear here once you reach it."
        variant="compact"
      />
    )
  }

  return (
    <div className="space-y-tile [&_thead_button]:min-h-11">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[var(--hairline-1)] py-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-text-tertiary">Latest trend</dt>
          <dd className="ledger-figure break-words font-semibold text-foreground">
            {formatCurrency(currentNetWorth)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-tertiary">Average growth</dt>
          <dd
            className={`ledger-figure break-words font-semibold ${
              hasGrowth ? 'text-app-green' : 'text-app-red'
            }`}
          >
            {hasGrowth ? `+${formatCurrency(Math.round(monthlyGrowth))}/mo` : 'Stalled'}
            {!hasGrowth && (
              <span className="mt-0.5 block text-xs font-normal text-text-quaternary">
                Positive growth is needed to project.
              </span>
            )}
            {compounding && (
              <span className="mt-0.5 block text-xs font-normal text-text-tertiary">
                {savingsGrowth.rate > 0 ? 'growing' : 'shrinking'} {formatPercent(Math.abs(savingsGrowth.rate) * 100)} a year
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-tertiary">Reached</dt>
          <dd className="ledger-figure font-semibold text-foreground">{reachedCount}</dd>
        </div>
        <div>
          <dt className="text-xs text-text-tertiary">Stable</dt>
          <dd className="ledger-figure font-semibold text-app-green">
            {stableCount}
            {reachedCount > 0 && (
              <span className="ml-1 text-xs font-normal text-text-tertiary">
                of {reachedCount}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <MilestoneStaircase rows={rows} currentNetWorth={currentNetWorth} anchorDate={anchorDate} />

      <details className="group border-y border-[var(--hairline-1)]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground">
          All {rows.length} milestones with dates
          <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        </summary>
        <div className="pb-4 pt-2">
          <MilestonesTable rows={rows} anchorDate={anchorDate} />
        </div>
      </details>

      <p className="max-w-4xl text-xs leading-relaxed text-muted-foreground">
        <span className="text-app-green">Stable</span> means your net worth never dropped below
        that threshold after the crossing.{' '}
        <span className="text-app-yellow">Reached, then dipped below</span> means you crossed it
        but later fell under it again. ETAs follow the chart&apos;s projection: your average monthly saving over the last 12
        months{compounding
          ? `, compounding at ${formatPercent(savingsGrowth.rate * 100)} a year (the CAGR of your yearly savings over the last ${savingsGrowth.years} years) for the ${PROJECTION_HORIZON_MONTHS / 12} years the chart shows, then held at that level`
          : ', held flat'}. Figures are book value (cash flows in minus out). Market gains on
        investments aren't tracked, so treat ETAs as estimates, not advice.
      </p>
    </div>
  )
}
