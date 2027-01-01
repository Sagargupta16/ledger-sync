import { formatCurrencyShort, formatPercent, getActiveLocale } from '@/lib/formatters'
import { pctChange } from '../utils'
import { ChangeIcon } from './ChangeIcon'

interface QuickStatProps {
  label: string
  valueA: number
  valueB: number
  isCurrency?: boolean
  /** What each period's value belongs to, e.g. its top category. */
  nameA?: string
  nameB?: string
}

function getDeltaPrefix(delta: number): string {
  if (delta > 0) return '+'
  if (delta < 0) return '-'
  return ''
}

export function QuickStat({
  label, valueA, valueB, isCurrency, nameA, nameB,
}: Readonly<QuickStatProps>) {
  const fmt = (v: number) => (isCurrency ? formatCurrencyShort(v) : Math.round(v).toLocaleString(getActiveLocale()))

  // Signed delta vs Period A. These stats (counts, daily spend) have no
  // universal "good" direction, so the badge stays neutral: it only names
  // magnitude + direction, not a win/loss.
  const change = pctChange(valueB, valueA)
  const absDelta = valueB - valueA
  const isFlat = Math.abs(change) < 1
  // Only the gain sign is added here: a count delta prints through `Math.round`,
  // which already carries its own minus sign, so reusing getDeltaPrefix would
  // render a negative count twice-signed.
  const countDeltaPrefix = absDelta > 0 ? '+' : ''
  const deltaText = isCurrency
    ? `${getDeltaPrefix(absDelta)}${formatCurrencyShort(Math.abs(absDelta))}`
    : `${countDeltaPrefix}${fmt(absDelta)}`

  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-xl font-semibold tracking-tight">{fmt(valueB)}</span>
        <span className="text-xs text-muted-foreground">was {fmt(valueA)}</span>
      </p>
      {nameB && (
        <p className="mt-0.5 break-words text-xs text-muted-foreground">
          {nameB}
          {nameA && nameA !== nameB ? `, was ${nameA}` : ''}
        </p>
      )}
      <div className={`mt-1 flex items-center gap-1 text-xs font-medium ${isFlat ? 'text-muted-foreground' : 'text-text-secondary'}`}>
        <ChangeIcon change={change} size="w-3 h-3" />
        <span className="tabular-nums">{deltaText}</span>
        {!isFlat && (
          <span className="text-text-tertiary">
            ({formatPercent(change, true, 0)})
          </span>
        )}
      </div>
    </div>
  )
}
