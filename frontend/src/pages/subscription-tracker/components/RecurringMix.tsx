import SplitBar, { type SplitPart } from '@/components/shared/SplitBar'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { cn } from '@/lib/cn'
import { formatCurrency, formatCurrencyCompact } from '@/lib/formatters'

import type { RecurringSummary } from '../types'

const AMOUNT = { formatter: formatCurrencyCompact }

/** Recurring income as one bar: what the bills take and what is left, or how far the bills run past it. */
export default function RecurringMix({
  summary,
  monthlyTransfers,
}: Readonly<{ summary: RecurringSummary; monthlyTransfers: number }>) {
  const { monthlyIncome: income, monthlyExpense: expense, netMonthly: net } = summary
  // Without a recurring income on record the bills are a total, not a shortfall.
  const billsOnly = income === 0 && expense > 0
  const short = net < 0 && !billsOnly
  let meaning = net < 0 ? 'short each month' : 'left each month'
  if (billsOnly) meaning = 'in bills each month'

  const rest: SplitPart = short
    ? { label: 'Bills past income', value: -net, fill: colors.app.orange }
    : { label: 'Left', value: billsOnly ? 0 : net, fill: colors.app.green }
  const parts: SplitPart[] = [
    { label: short ? 'Bills covered by income' : 'Bills', value: short ? income : expense, fill: colors.app.red },
    rest,
  ].filter((part) => part.value > 0)

  return (
    <section aria-label="Recurring each month" className="ledger-panel ink-surface space-y-3 p-panel">
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className={cn('ledger-figure text-3xl font-semibold leading-tight tracking-tight', short ? 'text-app-red' : 'text-foreground')}>
          {formatCurrencyCompact(Math.abs(net))}
        </span>
        <span className="text-xs text-muted-foreground">
          {meaning}
          {income > 0 && `, bills take ${Math.round((expense / income) * 100)}% of recurring income`}
        </span>
      </p>

      {parts.length > 0 && (
        <div className={cn('relative', short && 'py-1')}>
          <SplitBar
            parts={parts}
            ariaLabel={`${formatCurrency(income)} recurring income and ${formatCurrency(expense)} recurring expenses per month`}
          />
          {short && (
            <span
              aria-hidden="true"
              className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
              style={{ left: `${(income / expense) * 100}%` }}
            />
          )}
        </div>
      )}

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {parts.map(({ label, value, fill }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: fill }} aria-hidden="true" />
            {label} <Money value={value} {...AMOUNT} />
          </li>
        ))}
        {income > 0 && (
          <li className="flex items-center gap-1.5">
            {short && <span className="h-3 w-0.5 shrink-0 rounded-full bg-foreground" aria-hidden="true" />}
            {short ? 'Income mark' : 'Income, the full bar'} <Money value={income} {...AMOUNT} />
          </li>
        )}
        {short && <li>All bills <Money value={expense} {...AMOUNT} /></li>}
        {/* Paused items stand outside the bar, so they carry no swatch. */}
        {summary.pausedExpenseCount > 0 && (
          <li className="flex items-center gap-1.5">
            <span>Paused expenses ({summary.pausedExpenseCount})</span>
            <Money value={summary.pausedMonthlyExpense} {...AMOUNT} />
          </li>
        )}
        {monthlyTransfers > 0 && (
          <li>Transfers <Money value={monthlyTransfers} {...AMOUNT} /> each month, not counted</li>
        )}
        <li>{summary.count} confirmed or recent</li>
      </ul>
    </section>
  )
}
