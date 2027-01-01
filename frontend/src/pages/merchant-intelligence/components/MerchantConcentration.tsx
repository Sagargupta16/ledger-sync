import { ProgressBar } from '@/components/shared'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatPercent, getActiveLocale } from '@/lib/formatters'

import { toLabelKind } from '../merchantUtils'
import type { MerchantRow, MerchantStats } from '../types'

interface MerchantConcentrationProps {
  readonly rows: readonly MerchantRow[]
  readonly stats: MerchantStats
}

/** How many leaders to list. */
const LEADER_COUNT = 6

/**
 * The "vital few" leaderboard, the payee curve's other view.
 *
 * The chart answers how concentrated spending is; this answers who the
 * concentration actually is, with each payee's share drawn against the largest
 * one so the ranking is readable without hovering a chart.
 */
export default function MerchantConcentration({
  rows,
  stats,
}: MerchantConcentrationProps) {
  const leaders = [...rows]
    .sort((a, b) => b.total_spent - a.total_spent)
    .slice(0, LEADER_COUNT)

  if (leaders.length === 0) return null

  const maxSpend = leaders[0].total_spent

  return (
      <ol className="m-0 grid list-none gap-x-8 gap-y-3 p-0 lg:grid-cols-2">
        {leaders.map((row, index) => {
          const share =
            stats.trackedSpend > 0 ? (row.total_spent / stats.trackedSpend) * 100 : 0
          const isNote = toLabelKind(row.label_kind) === 'descriptor'
          const monthsActive = row.months_active ?? 1
          return (
            <li key={`${row.merchant}-${row.label_kind ?? 'unclassified'}`}>
              <div className="flex min-w-0 items-baseline justify-between gap-3">
                <p className="min-w-0 truncate text-sm text-foreground">
                  <span className="mr-1.5 tabular-nums text-text-tertiary">{index + 1}.</span>
                  {row.merchant}
                  {isNote && <span className="ml-1.5 text-xs text-text-tertiary">(note)</span>}
                </p>
                <Money value={row.total_spent} className="text-sm" />
              </div>
              <div className="mt-1 flex items-center gap-2.5">
                {/* Wrapper, not `flex-1` on ProgressBar itself: it renders its
                    own `w-full` track, and stacking flex-basis on that class
                    would be a Tailwind width conflict. */}
                <div className="min-w-0 flex-1">
                  <ProgressBar
                    value={row.total_spent}
                    max={maxSpend}
                    color={
                      index < stats.vitalFewCount ? colors.app.blue : colors.text.tertiary
                    }
                    ariaLabel={`${row.merchant} spend relative to the largest payee`}
                  />
                </div>
                <span className="w-14 shrink-0 text-right text-xs tabular-nums text-text-tertiary">
                  {formatPercent(share)}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-text-tertiary">
                {row.transaction_count.toLocaleString(getActiveLocale())} {row.transaction_count === 1 ? 'payment' : 'payments'} across{' '}
                {monthsActive} {monthsActive === 1 ? 'month' : 'months'}
              </p>
            </li>
          )
        })}
      </ol>
  )
}
