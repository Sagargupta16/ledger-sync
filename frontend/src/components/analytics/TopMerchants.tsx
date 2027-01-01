import { useMemo, useState } from 'react'

import { motion } from 'motion/react'

import ChartEmptyState from '@/components/shared/ChartEmptyState'
import ErrorState from '@/components/shared/ErrorState'
import { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import ProgressBar from '@/components/shared/ProgressBar'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { useMerchantIntelligence } from '@/hooks/api/useAnalyticsV2'
import { formatCurrency, formatDate, getActiveLocale } from '@/lib/formatters'
import {
  toLabelKind,
  usableMerchants,
} from '@/pages/merchant-intelligence/merchantUtils'
import type { MerchantRow } from '@/pages/merchant-intelligence/types'

interface TopMerchantsProps {
  /**
   * When set, only payees whose PRIMARY category matches are listed.
   *
   * The rollup stores one category per payee, not a per-category split, so a
   * payee that spans categories is matched on its primary one and its total is
   * its whole spend. The card says so under the heading rather than implying
   * the amounts were re-cut per category.
   */
  readonly categoryFilter?: string | null
}

const TOP_N = 10

/** Rollup floor: the backend already drops single-payment labels. */
const MIN_TRANSACTIONS = 2
const ROW_LIMIT = 200

const count = (value: number) => value.toLocaleString(getActiveLocale())

const monthYear = (date: string) => formatDate(date, { month: 'short', year: 'numeric' })

/** "May 2023 to Jul 2026": the first to the last payment behind these rows. */
function coveredDates(rows: readonly MerchantRow[]): string | null {
  const first = rows.map((row) => row.first_transaction ?? '').filter(Boolean).sort((a, b) => a.localeCompare(b))[0]
  const last = rows.map((row) => row.last_transaction ?? '').filter(Boolean).sort((a, b) => b.localeCompare(a))[0]
  return first && last ? `${monthYear(first)} to ${monthYear(last)}` : null
}

/**
 * Top payees, read from the server-side merchant rollup.
 *
 * This used to call `useTransactions()` with no arguments -- the entire ledger
 * (~3.8 MB on a real account) into the browser just to re-split notes in JS on
 * every render. The backend already extracts, aggregates and brand-classifies
 * merchants in `core/analytics/merchants.py`, so this reads that instead: one
 * bounded payload, and the same brand/descriptor honesty the dedicated page has.
 *
 * The trade the rollup forces: it is whole-ledger and one-category-per-payee, so
 * this card cannot honour a date window and cannot re-cut a payee's spend by
 * category. It therefore takes no `dateRange` at all (a prop that only changed
 * a subtitle was worse than none) and states its real scope in the header.
 */
export default function TopMerchants({ categoryFilter }: TopMerchantsProps) {
  const { data, isPending, isError, refetch } = useMerchantIntelligence({
    min_transactions: MIN_TRANSACTIONS,
    limit: ROW_LIMIT,
  })
  const [viewMode, setViewMode] = useState<'amount' | 'frequency'>('amount')

  const rows = useMemo<MerchantRow[]>(
    () => usableMerchants(data ?? []).filter((row) => !categoryFilter || row.category === categoryFilter),
    [data, categoryFilter],
  )
  const merchants = useMemo<MerchantRow[]>(() => {
    // Spread-then-sort, not `toSorted`: toSorted needs Firefox 115 and Vite 8's
    // default `baseline-widely-available` target is firefox114, with no polyfill
    // injected. Guarded by `lib/demo/__tests__/browserTargetBuiltins.test.ts`.
    const sorted = [...rows].sort((a, b) =>
      viewMode === 'amount'
        ? b.total_spent - a.total_spent
        : b.transaction_count - a.transaction_count,
    )
    return sorted.slice(0, TOP_N)
  }, [rows, viewMode])

  const totalAtTop = merchants.reduce((sum, m) => sum + m.total_spent, 0)
  const visitsAtTop = merchants.reduce((sum, m) => sum + m.transaction_count, 0)
  const maxMetric = merchants.reduce(
    (max, m) => Math.max(max, viewMode === 'amount' ? m.total_spent : m.transaction_count),
    0,
  )

  // One line, always shown, naming both limits of the rollup this reads. The
  // category variant additionally warns that a payee's total is its full spend:
  // the rollup keeps a single primary category per payee, so a payee that spans
  // categories cannot be split and one whose primary category differs is absent.
  const dates = coveredDates(rows)
  const scope = categoryFilter
    ? `All-time payees whose main category is ${categoryFilter}, at their full spend`
    : 'All-time totals per payee, not filtered by the date range above'
  const subtitle = dates ? `${scope}. Payments from ${dates}.` : scope

  if (isPending) {
    return <ChartSkeleton height="h-80" />
  }

  if (isError) {
    return (
      <ErrorState
        variant="card"
        title="Unable to load top merchants"
        message="Your payee totals couldn't be loaded. Try again to see where you spend most."
        onRetry={() => { void refetch() }}
      />
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="ledger-panel p-panel"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-panel-title">Top merchants</h3>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="pill-group flex">
          <button
            type="button"
            onClick={() => setViewMode('amount')}
            aria-pressed={viewMode === 'amount'}
            className="pill-option min-h-11 px-3 py-2 text-xs font-medium lg:pointer-fine:min-h-8 lg:pointer-fine:py-1"
          >
            Amount
          </button>
          <button
            type="button"
            onClick={() => setViewMode('frequency')}
            aria-pressed={viewMode === 'frequency'}
            className="pill-option min-h-11 px-3 py-2 text-xs font-medium lg:pointer-fine:min-h-8 lg:pointer-fine:py-1"
          >
            Frequency
          </button>
        </div>
      </div>

      {merchants.length === 0 ? (
        <ChartEmptyState message="No payees identified yet. Transaction notes are what name a payee." />
      ) : (
        // A ranked list with an inline proportional bar per row reads merchant
        // magnitudes more accurately than a >7-slice donut did -- and it keeps
        // the rich per-merchant detail (visits, avg) the donut couldn't show.
        <ol className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
          {merchants.map((merchant, index) => {
            const metric = viewMode === 'amount' ? merchant.total_spent : merchant.transaction_count
            const isNote = toLabelKind(merchant.label_kind) === 'descriptor'
            return (
              <li key={`${merchant.merchant}-${merchant.label_kind ?? 'unclassified'}`} className="min-w-0">
              <div className="flex items-baseline gap-3">
                <span aria-hidden="true" className="w-5 shrink-0 text-right text-xs tabular-nums text-text-tertiary">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 break-words text-sm font-medium">{merchant.merchant}</p>
                  <p className="text-xs text-muted-foreground">
                    {viewMode === 'amount'
                      ? `${count(merchant.transaction_count)} payments`
                      : `${formatCurrency(merchant.total_spent)} total`}{' '}
                    &middot; Avg {formatCurrency(merchant.avg_transaction)}
                    {isNote && (
                      <span
                        className="ml-1.5 text-[11px] text-text-tertiary"
                        title="Raw transaction note, so this describes what was bought rather than who was paid."
                      >
                        (note)
                      </span>
                    )}
                  </p>
                </div>
                {viewMode === 'amount' ? (
                  <Money value={merchant.total_spent} bold className="text-sm" />
                ) : (
                  <span className="shrink-0 whitespace-nowrap text-sm font-medium tabular-nums">
                    {count(merchant.transaction_count)} payments
                  </span>
                )}
              </div>
              <ProgressBar value={metric} max={maxMetric} color={colors.app.blue} className="ml-8 mt-1.5 w-[calc(100%-2rem)]" />
              </li>
            )
          })}
        </ol>
      )}

      {merchants.length > 0 && (
        <p className="mt-5 border-t border-[var(--hairline-1)] pt-3 text-xs tabular-nums text-muted-foreground">
          Top {merchants.length} together: <span className="font-medium text-foreground">{formatCurrency(totalAtTop)}</span> over {count(visitsAtTop)} payments
        </p>
      )}
    </motion.div>
  )
}
