import { motion } from 'motion/react'

import { chartTransition } from '@/components/charts/chartMotion'
import { Money } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatCurrency, formatCurrencyCompact } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import type { RecurringSummary } from '../types'

/** What is left of recurring income after recurring bills, and the split behind it. */
export default function RecurringMix({ summary }: Readonly<{ summary: RecurringSummary }>) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const { monthlyIncome: income, monthlyExpense: expense, netMonthly: net } = summary
  const total = income + expense
  // Without a recurring income on record the bills are a total, not a shortfall.
  const billsOnly = income === 0 && expense > 0
  let meaning = net < 0 ? 'short each month' : 'left each month'
  if (billsOnly) meaning = 'in bills each month'
  const legend = [
    { label: 'Income', value: income, dot: 'bg-app-green' },
    { label: 'Bills', value: expense, dot: 'bg-app-red' },
    ...(summary.pausedExpenseCount > 0
      ? [{ label: `Paused expenses (${summary.pausedExpenseCount})`, value: summary.pausedMonthlyExpense, dot: 'bg-[var(--chart-neutral)]' }]
      : []),
  ]

  return (
    <section aria-label="Recurring each month" className="ledger-panel space-y-3 p-4 sm:p-5">
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className={cn('ledger-figure text-3xl font-semibold leading-tight tracking-tight', net < 0 && !billsOnly ? 'text-app-red' : 'text-foreground')}>
          {formatCurrencyCompact(Math.abs(net))}
        </span>
        <span className="text-xs text-muted-foreground">
          {meaning}
          {income > 0 && `, bills take ${Math.round((expense / income) * 100)}% of recurring income`}
        </span>
      </p>

      {total > 0 && (
        <motion.div
          role="img"
          aria-label={`${formatCurrency(income)} recurring income and ${formatCurrency(expense)} recurring expenses per month`}
          className="flex h-4 w-full gap-0.5 overflow-hidden rounded"
          initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={chartTransition('area', !reduced)}
        >
          {income > 0 && <span className="h-full bg-app-green" style={{ width: `${(income / total) * 100}%` }} />}
          {expense > 0 && <span className="h-full bg-app-red" style={{ width: `${(expense / total) * 100}%` }} />}
        </motion.div>
      )}

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {legend.map(({ label, value, dot }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={cn('size-2 shrink-0 rounded-[2px]', dot)} aria-hidden="true" />
            {label} <Money value={value} formatter={formatCurrencyCompact} />
          </li>
        ))}
        <li>{summary.count} active</li>
      </ul>
    </section>
  )
}
