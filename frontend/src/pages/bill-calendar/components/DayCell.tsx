import type { FocusEventHandler, KeyboardEventHandler } from 'react'

import { formatCurrency, formatCurrencyShort, formatDate } from '@/lib/formatters'
import { getBillDotColor } from '../billUtils'
import type { PlacedBill } from '../types'

// Dot diameter (px) scales with amount so a heavy bill reads as a bigger dot.
// Floored so even the smallest bill stays tappable/visible.
const MIN_DOT_PX = 4
const MAX_DOT_PX = 9

interface Props {
  year: number
  month: number
  day: number
  isToday: boolean
  isSelected: boolean
  isCurrentMonth: boolean
  bills: PlacedBill[]
  /**
   * The dot-size reference: the largest recurring bill in the viewed month (a
   * larger card amount draws at the largest size), or the largest card entry
   * when the month has no recurring bill.
   */
  maxBillAmount: number
  tabIndex: number
  onFocus: FocusEventHandler<HTMLButtonElement>
  onKeyDown: KeyboardEventHandler<HTMLButtonElement>
  onClick: () => void
}

export default function DayCell({
  year,
  month,
  day,
  isToday,
  isSelected,
  isCurrentMonth,
  bills,
  maxBillAmount,
  tabIndex,
  onFocus,
  onKeyDown,
  onClick,
}: Readonly<Props>) {
  const hasBills = bills.length > 0
  const maxDotsShown = 3
  const firstBill = bills.at(0)

  const dotSize = (amount: number): number => {
    if (maxBillAmount <= 0) return MIN_DOT_PX
    const ratio = Math.min(1, Math.max(0, amount / maxBillAmount))
    return MIN_DOT_PX + ratio * (MAX_DOT_PX - MIN_DOT_PX)
  }

  const opacityClass = isCurrentMonth ? '' : 'opacity-30'
  const selectionClass = (() => {
    if (isSelected) return 'bg-app-blue/20 border border-app-blue/40'
    const hoverClass = isCurrentMonth ? 'hover:bg-[var(--overlay-4)]' : ''
    return `${hoverClass} border border-transparent ${isCurrentMonth ? 'bg-[var(--overlay-1)]' : ''}`
  })()
  const todayBorderClass = isToday && !isSelected ? 'ring-2 ring-app-blue/50' : ''
  const interactionClass = isCurrentMonth ? 'cursor-pointer' : 'cursor-default'

  const dayNumberClass = (() => {
    if (isToday) return 'w-7 h-7 flex items-center justify-center rounded-full bg-app-blue text-primary-foreground'
    if (isSelected) return 'text-app-blue'
    if (isCurrentMonth) return 'text-foreground'
    return 'text-text-quaternary'
  })()

  const billLabel = (() => {
    if (!hasBills) return 'no bills'
    const named = bills.map((bill) => (bill.amount > 0 ? `${bill.name} ${formatCurrency(bill.amount)}` : bill.name))
    return `${bills.length} bill${bills.length === 1 ? '' : 's'}: ${named.join(', ')}`
  })()
  const dateLabel = formatDate(new Date(year, month, day), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const ariaLabel = (() => {
    if (!isCurrentMonth) return `${dateLabel}, outside the current month`
    const todaySuffix = isToday ? ', today' : ''
    const selectedSuffix = isSelected ? ', selected' : ''
    return `${dateLabel}, ${billLabel}${todaySuffix}${selectedSuffix}`
  })()

  return (
    <button
      type="button"
      onClick={onClick}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      disabled={!isCurrentMonth}
      tabIndex={tabIndex}
      data-bill-calendar-day={isCurrentMonth ? day : undefined}
      aria-label={ariaLabel}
      aria-pressed={isCurrentMonth ? isSelected : undefined}
      className={`
        group relative flex min-h-[60px] min-w-11 w-full flex-col items-center justify-start rounded-2xl p-1 pt-2
        transition-colors duration-150 sm:min-h-24 sm:items-stretch sm:p-1.5
        ${interactionClass}
        ${opacityClass}
        ${selectionClass}
        ${todayBorderClass}
      `}
    >
      <span className="flex items-start justify-center sm:justify-between">
        <span className={`text-sm font-medium leading-none sm:ml-1 ${isToday ? '' : 'sm:mt-1'} ${dayNumberClass}`}>{day}</span>
        {bills.length > 1 && (
          <span className="mr-1 mt-1 hidden text-xs leading-none tabular-nums text-muted-foreground sm:inline" aria-hidden="true">
            +{bills.length - 1}
          </span>
        )}
      </span>

      {hasBills && (
        <div className="flex items-center gap-0.5 mt-1.5 flex-wrap justify-center sm:hidden" aria-hidden="true">
          {bills.slice(0, maxDotsShown).map((bill) => {
            const size = dotSize(bill.amount)
            // Faded: a paid statement or open-cycle spend, outside the totals.
            return (
              <div
                key={bill.key}
                className={`rounded-full flex-shrink-0 ${bill.informational ? 'opacity-50' : ''}`}
                style={{
                  width: size,
                  height: size,
                  backgroundColor: getBillDotColor(bill),
                }}
                title={bill.amount > 0 ? `${bill.name} -- ${formatCurrency(bill.amount)}` : bill.name}
              />
            )
          })}
          {bills.length > maxDotsShown && (
            <span className="text-[9px] text-muted-foreground ml-0.5">
              +{bills.length - maxDotsShown}
            </span>
          )}
        </div>
      )}
      {firstBill && (
        <span className="mt-auto hidden min-w-0 pt-1.5 text-left text-xs leading-4 sm:block" aria-hidden="true">
          <span
            className={`block rounded-xl px-2 py-1 ${firstBill.informational ? 'opacity-60' : ''}`}
            style={{ backgroundColor: `color-mix(in srgb, ${getBillDotColor(firstBill)} 16%, transparent)` }}
            title={firstBill.name}
          >
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: getBillDotColor(firstBill) }} />
              <span className="min-w-0 truncate font-medium text-foreground">{firstBill.name}</span>
            </span>
            {firstBill.amount > 0 && (
              <span className="block tabular-nums text-muted-foreground">{formatCurrencyShort(firstBill.amount)}</span>
            )}
          </span>
        </span>
      )}
    </button>
  )
}
