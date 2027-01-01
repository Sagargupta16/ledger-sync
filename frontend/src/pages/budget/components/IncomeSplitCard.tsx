import SplitBar from '@/components/shared/SplitBar'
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
            {formatDateShort(data.period.start)} to {formatDateShort(data.period.end)}, {completeMonthsLabel(data.period.months)}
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
              return (
                <li key={bucket} className="flex gap-2">
                  <Swatch fill={fill} />
                  <span>
                    <span className="block text-sm font-medium text-foreground">{label}</span>
                    Target {kind === 'cap' ? 'at most' : 'at least'} {data.targets[bucket]}%
                  </span>
                </li>
              )
            })}
            <li className="flex gap-2">
              <Swatch fill={UNALLOCATED_FILL} />
              <span>
                <span className="block text-sm font-medium text-foreground">
                  Unallocated <span className="tabular-nums">{formatCurrency(data.unallocated_amount)}</span>
                </span>
                {formatPercent(unallocated)} of income, {unallocated < 0 ? 'spent or invested past it' : 'neither spent nor invested'}
              </span>
            </li>
          </ul>
          <p className="text-xs leading-5 text-text-tertiary">
            The thin bar is the target split.{isOver && ' The upright mark is 100% of income.'}
          </p>
        </>
      )}
    </section>
  )
}

function Swatch({ fill }: { readonly fill: string }) {
  return <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: fill }} />
}

// The period bounds are `YYYY-MM-DD` calendar days; the string form keeps the
// day where `new Date(iso)` read it as UTC midnight.
function formatDateShort(iso: string): string {
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}

// Averages use complete months only, so a range inside the current month has
// none yet -- say so instead of "0 months".
function completeMonthsLabel(months: number): string {
  if (months === 0) return 'current month in progress'
  return `${months} complete ${months === 1 ? 'month' : 'months'}`
}
