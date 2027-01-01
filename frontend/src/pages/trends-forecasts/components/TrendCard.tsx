import LoadingSkeleton from '@/components/shared/LoadingSkeleton'
import { Money } from '@/components/ui'
import { formatPercent } from '@/lib/formatters'

import { getDirectionIcon } from '../trendsUtils'
import type { TrendDirection, TrendMetrics } from '../types'

interface Props {
  metrics: TrendMetrics
  icon: React.ElementType
  iconBgClass: string
  iconColorClass: string
  label: string
  isPositiveGood: boolean
  isLoading: boolean
  /** False when the period has no completed month, so there is nothing to measure. */
  hasData: boolean
  valueClassName?: string
  averageClassName?: string
  secondStatLabel?: string
  secondStatClassName?: string
  className?: string
}

function getTrendColor(direction: TrendDirection, positiveGood: boolean) {
  if (direction === 'stable') return 'text-muted-foreground'
  if (direction === 'up') return positiveGood ? 'text-app-green' : 'text-app-red'
  return positiveGood ? 'text-app-red' : 'text-app-green'
}

export default function TrendCard({
  metrics,
  icon: Icon,
  iconBgClass,
  iconColorClass,
  label,
  isPositiveGood,
  isLoading,
  hasData,
  valueClassName = 'text-foreground',
  averageClassName = 'text-foreground',
  secondStatLabel = 'Peak',
  secondStatClassName = 'text-foreground',
  className = '',
}: Readonly<Props>) {
  const secondStatValue = metrics.highest

  return (
    <article className={`ledger-panel min-w-0 p-panel ${className}`}>
      <div className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-xs font-medium leading-5 text-muted-foreground">{label}</p>
          <div className={`grid size-8 shrink-0 place-items-center rounded-full ${iconBgClass}`}>
            <Icon className={`size-4 ${iconColorClass}`} aria-hidden="true" />
          </div>
        </div>
        {isLoading && <LoadingSkeleton className="mt-2 h-7 w-28" />}
        {!isLoading && !hasData && (
          <>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-muted-foreground">Not available</p>
            <p className="mt-3 text-sm text-muted-foreground">No completed month in this period yet</p>
          </>
        )}
        {!isLoading && hasData && (
          <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${valueClassName}`}>
            <Money value={metrics.current} compactBelowSm bold className={`text-left ${valueClassName}`} />
          </p>
        )}
      </div>

      {!isLoading && hasData && (
        <div className="space-y-3">
          <div
            className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${getTrendColor(metrics.direction, isPositiveGood)}`}
          >
            {getDirectionIcon(metrics.direction)}
            <span className="text-sm font-semibold tabular-nums">
              {metrics.changePercent === null ? '--' : formatPercent(metrics.changePercent, true)}
            </span>
            <span className="text-text-tertiary text-sm">vs previous month</span>
          </div>
          <dl className="grid grid-cols-2 gap-tile border-t border-[var(--hairline-1)] pt-3">
            <div className="min-w-0">
              <dt className="text-xs text-text-tertiary">Average</dt>
              <dd className={`mt-1 break-words text-sm font-medium tabular-nums ${averageClassName}`}>
                <Money value={metrics.average} compactBelowSm className={`text-left ${averageClassName}`} />
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-text-tertiary">{secondStatLabel}</dt>
              <dd
                className={`mt-1 break-words text-sm font-medium tabular-nums ${secondStatClassName}`}
              >
                <Money value={secondStatValue} compactBelowSm className={`text-left ${secondStatClassName}`} />
              </dd>
            </div>
          </dl>
        </div>
      )}
    </article>
  )
}
