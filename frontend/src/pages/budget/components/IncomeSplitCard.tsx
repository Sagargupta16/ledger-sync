import type { ReactNode } from 'react'

import SplitBar from '@/components/shared/SplitBar'
import { getTodayKey } from '@/lib/dateUtils'
import { formatCurrency, formatDate, formatPercent } from '@/lib/formatters'
import type { SpendingRuleResponse } from '@/services/api/analyticsV2'

import { BUCKET_META, BUCKET_ORDER } from '../bucketMeta'

const UNALLOCATED_FILL = 'var(--chart-neutral)'

/** The whole income of the period as one bar, over a thin bar of the targets on the same scale. */
export function IncomeSplitCard({ data }: { readonly data: SpendingRuleResponse }) {
  const hasIncome = data.income_total > 0
  const unallocated = data.unallocated_pct_of_income
  const parts = [
    ...BUCKET_ORDER.map((bucket) => ({
      label: BUCKET_META[bucket].label,
      value: data.buckets[bucket].pct_of_income,
      fill: BUCKET_META[bucket].fill,
    })),
    { label: 'Unallocated', value: unallocated, fill: UNALLOCATED_FILL },
  ]
  // Past 100 when spending plus investing outran income: the bar then runs over the income mark.
  const drawn = Math.max(100, parts.reduce((sum, part) => sum + Math.max(0, part.value), 0))
  const isOver = drawn > 100.05
  const withdrawn = Math.max(0, -data.savings_amount)
  const targets = BUCKET_ORDER.map((bucket) => ({
    label: BUCKET_META[bucket].label,
    value: data.targets[bucket],
    fill: `color-mix(in srgb, ${BUCKET_META[bucket].fill} 45%, transparent)`,
  }))

  return (
    <section aria-label="Income split" className="ledger-panel space-y-4 p-panel">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h3 className="text-panel-title text-foreground">Where the income went</h3>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            {formatDateShort(data.period.start)} to {formatDateShort(data.period.end > getTodayKey() ? getTodayKey() : data.period.end)}, {completeMonthsLabel(data.period.months)}
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-xs text-muted-foreground">Income</dt>
            <dd className="ledger-figure mt-0.5 text-xl font-semibold tabular-nums text-foreground">{formatCurrency(data.income_total)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Expenses</dt>
            <dd className="ledger-figure mt-0.5 text-xl font-semibold tabular-nums text-foreground">{formatCurrency(data.expense_total)}</dd>
          </div>
        </dl>
      </div>

      {hasIncome && (
        <>
          <div className="relative space-y-1.5 py-1">
            <SplitBar
              parts={parts}
              total={drawn}
              height={32}
              ariaLabel={`Share of income: ${parts.map((part) => `${part.label} ${formatPercent(part.value)}`).join(', ')}`}
            />
            <SplitBar
              parts={targets}
              total={drawn}
              height={8}
              ariaLabel={`Targets: ${targets.map((part) => `${part.label} ${part.value}%`).join(', ')}`}
            />
            {isOver && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                style={{ left: `${(100 / drawn) * 100}%` }}
              />
            )}
          </div>

          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs leading-5 text-muted-foreground lg:grid-cols-4">
            {BUCKET_ORDER.map((bucket) => {
              const { label, fill, kind } = BUCKET_META[bucket]
              const { amount, pct_of_income: share } = data.buckets[bucket]
              return (
                <LegendEntry key={bucket} label={label} amount={amount} fill={fill}>
                  {formatPercent(share)} of income, target {kind === 'cap' ? 'at most' : 'at least'} {data.targets[bucket]}%
                </LegendEntry>
              )
            })}
            <LegendEntry label="Unallocated" amount={data.unallocated_amount} fill={UNALLOCATED_FILL}>
              {formatPercent(unallocated)} of income, {unallocated < 0 ? 'spent or invested past it' : 'neither spent nor invested'}
            </LegendEntry>
          </ul>
          <p className="text-xs leading-5 text-text-tertiary">
            The thin bar is the target split.{isOver && ' The upright mark is 100% of income.'}
            {withdrawn > 0 && ` ${formatCurrency(withdrawn)} came out of investments, so there was more than the income to spend or keep.`}
          </p>
        </>
      )}
    </section>
  )
}

interface LegendEntryProps {
  readonly label: string
  readonly amount: number
  readonly fill: string
  readonly children: ReactNode
}

/** One colour of the bar: its amount over its share of income. */
function LegendEntry({ label, amount, fill, children }: LegendEntryProps) {
  return (
    <li className="flex gap-2">
      <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: fill }} />
      <span className="min-w-0">
        <span className="flex flex-wrap gap-x-1.5 text-sm font-medium text-foreground">
          {label} <span className="whitespace-nowrap tabular-nums">{formatCurrency(amount)}</span>
        </span>
        {children}
      </span>
    </li>
  )
}

// The period bounds are `YYYY-MM-DD` calendar days; the string form keeps the
// day where `new Date(iso)` read it as UTC midnight.
function formatDateShort(iso: string): string {
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}

// Averages use complete months only; a range can hold none, such as the current
// month or half of an earlier one. Say so instead of "0 months".
function completeMonthsLabel(months: number): string {
  if (months === 0) return 'no complete month'
  return `${months} complete ${months === 1 ? 'month' : 'months'}`
}
