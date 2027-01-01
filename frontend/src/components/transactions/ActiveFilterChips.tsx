import { X } from 'lucide-react'

import { Button } from '@/components/ui'
import { BASE_CURRENCY, getCurrencyMeta } from '@/constants/currencies'
import { formatDate, getActiveLocale } from '@/lib/formatters'

import type { FilterValues } from './TransactionFilters'

type ChipKey = Exclude<keyof FilterValues, 'query'>

const LABELS: Record<ChipKey, string> = {
  type: 'Type',
  category: 'Category',
  account: 'Account',
  tag: 'Tag',
  start_date: 'From',
  end_date: 'To',
  min_amount: 'Min',
  max_amount: 'Max',
}

function chipValue(key: ChipKey, value: string | number): string {
  if (typeof value === 'number') {
    return `${getCurrencyMeta(BASE_CURRENCY).symbol}${value.toLocaleString(getActiveLocale())}`
  }
  if (key === 'start_date' || key === 'end_date') {
    return formatDate(value, { month: 'short', day: '2-digit', year: 'numeric' })
  }
  return value
}

interface ActiveFilterChipsProps {
  filters: FilterValues
  viewName?: string
  onRemove: (key: ChipKey) => void
  onClear: () => void
}

/** What is applied, readable with the panel closed. The search text already shows in its box. */
export default function ActiveFilterChips({ filters, viewName, onRemove, onClear }: Readonly<ActiveFilterChipsProps>) {
  const chips = (Object.keys(LABELS) as ChipKey[]).flatMap((key) => {
    const value = filters[key]
    return value === undefined || value === ''
      ? []
      : [{ key, text: `${LABELS[key]}: ${chipValue(key, value)}` }]
  })
  if (chips.length === 0 && !viewName) return null

  return (
    <div className="flex items-center gap-2 max-sm:overflow-x-auto sm:flex-wrap">
      {/* On a phone Clear sits here instead of taking a row of its own. */}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onClear}
        className="shrink-0 px-2 text-app-red hover:bg-app-red/10 hover:text-app-red sm:hidden"
        aria-label="Clear all filters"
      >
        Clear
      </Button>
      {viewName && <span className="shrink-0 text-xs font-semibold text-foreground">View: {viewName}</span>}
      {chips.map(({ key, text }) => (
        <Button
          key={key}
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onRemove(key)}
          className="shrink-0 whitespace-nowrap"
          aria-label={`Remove filter ${text}`}
        >
          {text}
          <X className="size-3.5" aria-hidden="true" />
        </Button>
      ))}
    </div>
  )
}
