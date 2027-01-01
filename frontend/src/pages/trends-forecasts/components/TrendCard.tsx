import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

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
  valueClassName?: string
  averageClassName?: string
  secondStatLabel?: string
  secondStatClassName?: string
  className?: string
}

function getTrendIcon(direction: TrendDirection, positiveGood: boolean) {
  if (direction === 'stable') {
    return <Minus className="size-5 text-muted-foreground" aria-hidden="true" />
  }
  if (direction === 'up') {
    return positiveGood ? (
      <TrendingUp className="size-5 text-app-green" aria-hidden="true" />
    ) : (
      <TrendingUp className="size-5 text-app-red" aria-hidden="true" />
    )
  }
  return positiveGood ? (
    <TrendingDown className="size-5 text-app-red" aria-hidden="true" />
  ) : (
    <TrendingDown className="size-5 text-app-green" aria-hidden="true" />
  )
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
        <div className="flex items-center gap-2.5">
          <div className={`shrink-0 rounded-full p-2 ${iconBgClass}`}>
            <Icon className={`size-4 ${iconColorClass}`} aria-hidden="true" />
          </div>
          <p className="min-w-0 flex-1 text-xs font-medium text-muted-foreground">{label}</p>
          {!isLoading && getTrendIcon(metrics.direction, isPositiveGood)}
        </div>
        {isLoading ? (
          <LoadingSkeleton className="mt-3 h-7 w-28" />
        ) : (
          <p className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${valueClassName}`}>
            <Money value={metrics.current} compactBelowSm bold className={`text-left ${valueClassName}`} />
          </p>
        )}
      </div>

      {!isLoading && (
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
