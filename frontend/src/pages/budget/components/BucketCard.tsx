import { readable } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { SpendingBucket, SpendingRuleBucket, SpendingRuleCategoryRow } from '@/services/api/analyticsV2'

import { BUCKET_META } from '../bucketMeta'
import { BucketCategories } from './BucketCategories'

interface Props {
  readonly bucket: SpendingBucket
  readonly figures: SpendingRuleBucket
  readonly rows: readonly SpendingRuleCategoryRow[]
  readonly months: number
  readonly hasIncome: boolean
}

/**
 * Colour of the points off target:
 * - Green: on-target (Needs<=50, Wants<=30, Savings>=20).
 * - Amber: within 5 points of missing the target (leaning wrong).
 * - Red: clearly off-target (5+ points wrong side).
 */
function statusClass(scoreDelta: number): string {
  if (scoreDelta >= 0) return 'text-app-green'
  return scoreDelta > -5 ? 'text-app-orange' : 'text-app-red'
}

/** "19 pts under the limit": which side of the target, in words, as a sign reads the wrong way for a maximum. */
function deltaLabel(scoreDelta: number, kind: 'cap' | 'floor'): string {
  const points = Math.round(Math.abs(scoreDelta))
  if (points === 0) return 'on target'
  const isOver = kind === 'cap' ? scoreDelta < 0 : scoreDelta > 0
  return `${points} ${points === 1 ? 'pt' : 'pts'} ${isOver ? 'over' : 'under'} the ${kind === 'cap' ? 'limit' : 'minimum'}`
}

/** One bucket: its amount, share and distance from target, over the categories behind it. */
export function BucketCard({ bucket, figures, rows, months, hasIncome }: Props) {
  const { label, description, icon: Icon, fill, kind } = BUCKET_META[bucket]

  return (
    <section className="ledger-panel flex h-full min-w-0 flex-col" aria-label={`${label} bucket`}>
      <div className="space-y-3 p-panel pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-panel-title text-foreground">{label}</h3>
            <p className="mt-0.5 text-pretty text-xs leading-5 text-muted-foreground">{description}</p>
          </div>
          <span
            className="grid size-8 shrink-0 place-items-center rounded-full"
            style={{ color: readable(fill), backgroundColor: `color-mix(in srgb, ${fill} 14%, transparent)` }}
            aria-hidden="true"
          >
            <Icon className="size-4" />
          </span>
        </div>
        <p className="ledger-figure break-words text-2xl font-semibold leading-tight tabular-nums text-foreground">
          {formatCurrency(figures.amount)}
        </p>
        {hasIncome && (
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs leading-5 tabular-nums">
            <span className="text-muted-foreground">
              <span className="text-sm font-semibold text-foreground">{formatPercent(figures.pct_of_income)}</span> of income
            </span>
            <span className={`inline-flex items-center gap-1.5 font-medium ${statusClass(figures.score_delta)}`}>
              <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
              {deltaLabel(figures.score_delta, kind)}
            </span>
          </p>
        )}
      </div>
      <BucketCategories label={label} rows={rows} months={months} />
    </section>
  )
}
