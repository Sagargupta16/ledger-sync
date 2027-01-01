import { useMemo, useState } from 'react'

import { Money } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import type { SpendingRuleCategoryRow } from '@/services/api/analyticsV2'

import { CategoryRow, type CategoryRowWithMeta } from './CategoryRow'

/** Cap visible rows per bucket -- rows 11+ collapse into "Other (N more)". */
const TOP_N = 10

/**
 * `avg_monthly` is each row's COMPLETE-month total over the period's complete
 * months (the in-progress month is excluded, empty months count as 0), while
 * `total_amount` still includes the partial month. So the rollup's average is
 * the sum of its rows' averages, never a total divided by the month count.
 */
function buildBucketRows(
  bucketRows: readonly SpendingRuleCategoryRow[],
): readonly CategoryRowWithMeta[] {
  const sorted = [...bucketRows].sort((a, b) => b.total_amount - a.total_amount)
  if (sorted.length <= TOP_N) return sorted

  const top = sorted.slice(0, TOP_N)
  const tail = sorted.slice(TOP_N)
  const tailTotal = tail.reduce((s, r) => s + r.total_amount, 0)
  const tailAvg = tail.reduce((s, r) => s + r.avg_monthly, 0)
  const tailTxns = tail.reduce((s, r) => s + r.txn_count, 0)
  const tailMonths = Math.max(0, ...tail.map((r) => r.months_seen))

  return [
    ...top,
    {
      category: `Other (${tail.length} more)`,
      subcategory: null,
      bucket: sorted[0].bucket,
      total_amount: tailTotal,
      avg_monthly: tailAvg,
      txn_count: tailTxns,
      months_seen: tailMonths,
      top_subs: [],
      _isOther: true,
      _rollup: tail,
    },
  ]
}

interface Props {
  readonly label: string
  readonly rows: readonly SpendingRuleCategoryRow[]
  readonly months: number
}

/** The categories of one bucket by monthly average, with their sum on top; their totals when no month is complete. */
export function BucketCategories({ label, rows, months }: Props) {
  const [expandedOther, setExpandedOther] = useState(false)

  const visible = useMemo(() => buildBucketRows(rows), [rows])
  const rollupRow = useMemo(
    () => visible.find((row) => row._isOther),
    [visible],
  )
  // Same basis as the row averages (complete months only); see buildBucketRows.
  const amountOf = (row: SpendingRuleCategoryRow) => (months === 0 ? row.total_amount : row.avg_monthly)
  const bucketAmount = rows.reduce((sum, r) => sum + amountOf(r), 0)

  if (rows.length === 0) {
    return (
      <p className="mx-panel border-t border-[var(--hairline-1)] py-4 text-xs leading-5 text-muted-foreground">
        {label === 'Savings' ? 'No money moved into or out of investments in this period.' : `Nothing spent on ${label} in this period.`}
      </p>
    )
  }

  return (
    <>
      <div className="mx-panel flex items-baseline justify-between gap-3 border-t border-[var(--hairline-1)] pt-3 text-xs text-muted-foreground">
        <span>
          {rows.length} {rows.length === 1 ? 'category' : 'categories'}, {months === 0 ? 'total, no complete month in this range' : 'monthly average'}
        </span>
        <Money value={bucketAmount} bold className="text-sm" />
      </div>

      <div className="p-2 pt-1 flex flex-col gap-0.5">
        {visible.map((row) => {
          const key = row._isOther ? '__other__' : `${row.category}::${row.subcategory ?? ''}`
          return (
            <CategoryRow
              key={key}
              row={row}
              amount={amountOf(row)}
              isOther={!!row._isOther}
              expanded={expandedOther}
              onToggle={row._isOther ? () => setExpandedOther((v) => !v) : undefined}
            />
          )
        })}

        {/* "Other" expanded contents: full list of rolled-up categories */}
        {expandedOther && rollupRow?._rollup && (
          <div className="mt-1 ml-6 pl-3 border-l border-[var(--hairline-2)] space-y-1">
            {rollupRow._rollup.map((r) => (
              <div
                key={`${r.category}::${r.subcategory ?? ''}`}
                className="flex items-baseline gap-2"
              >
                <span className="min-w-0 flex-1 break-words text-xs text-foreground/70">
                  {r.category}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatCurrency(amountOf(r))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
