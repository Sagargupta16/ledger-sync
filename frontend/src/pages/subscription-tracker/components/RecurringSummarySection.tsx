import { PanelSkeleton } from '@/components/shared/LoadingSkeleton'
import { DataTable, Money, type DataTableColumn } from '@/components/ui'
import type { RecurringMonthlySubtotal } from '@/lib/recurringCalculations'

import type { RecurringSummary } from '../types'
import RecurringMix from './RecurringMix'

interface FreshnessRow {
  readonly label: string
  readonly subtotal: RecurringMonthlySubtotal
}

const FRESHNESS_COLUMNS: readonly DataTableColumn<FreshnessRow>[] = [
  {
    key: 'label',
    header: 'Status',
    mobilePrimary: true,
    cell: ({ label, subtotal }) => (
      <span className="text-xs font-medium text-foreground">
        <span className="block">{label}</span>
        <span className="mt-0.5 block font-normal text-text-tertiary">{subtotal.count} {subtotal.count === 1 ? 'item' : 'items'}</span>
      </span>
    ),
  },
  {
    key: 'expense',
    header: 'Expense/mo',
    align: 'right',
    cell: ({ subtotal }) => <Money value={subtotal.monthlyExpense} className="text-xs" />,
  },
  {
    key: 'income',
    header: 'Income/mo',
    align: 'right',
    cell: ({ subtotal }) => <Money value={subtotal.monthlyIncome} className="text-xs" />,
  },
]

interface RecurringSummarySectionProps {
  readonly isLoading: boolean
  readonly summary: RecurringSummary
  readonly monthlyTransfers: number
}

export default function RecurringSummarySection({ isLoading, summary, monthlyTransfers }: RecurringSummarySectionProps) {
  if (isLoading) return <PanelSkeleton blockClassName="h-24" />

  const freshnessRows: FreshnessRow[] = [
    { label: 'Confirmed or recent, in your totals', subtotal: summary },
    { label: 'Needs review', subtotal: summary.needsReview },
  ]
  if (summary.unassessed.count > 0) {
    freshnessRows.push({ label: 'Date or frequency unavailable', subtotal: summary.unassessed })
  }

  return (
    <>
      {(summary.count > 0 || summary.pausedExpenseCount > 0) && <RecurringMix summary={summary} monthlyTransfers={monthlyTransfers} />}

      {(summary.needsReview.count > 0 || summary.unassessed.count > 0) && (
        <section className="ledger-panel space-y-3 p-panel">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-foreground">Commitment freshness</h2>
            <p className="text-xs text-muted-foreground">
              Only confirmed and recently seen items count in the totals. Confirm an older one if you still pay it.
            </p>
          </div>
          <DataTable
            columns={FRESHNESS_COLUMNS}
            rows={freshnessRows}
            rowKey={(row) => row.label}
            ariaLabel="Monthly commitment estimates by freshness"
            mobileCards
          />
        </section>
      )}
    </>
  )
}
